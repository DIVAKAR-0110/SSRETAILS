from datetime import datetime
import os
import time

from django.conf import settings
import pyodbc
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from textile.serializers.Tools.tools import (
    BackupDatabaseSerializer,
    EXEVersionSerializer,
    IndexUpdationRunSerializer,
    OfflineCreationSerializer,
    OfflineSystemMasSerializer,
    StructureCheckAnalyzeSerializer,
)
from textile.views.MIS._helpers import fetch_active_locations
from textile.views.Reports.combine_reports import get_mas_connection, get_tran_connection


def _conn_for_db_type(db_type):
    return get_tran_connection() if db_type == "Transaction" else get_mas_connection()


def _format_sql_type(col):
    ctype = (col["col_type"] or "").lower()
    length = col["col_length"] or 0
    prec = col["xprec"] or 0
    scale = col["xscale"] or 0
    if ctype in ("varchar", "nvarchar", "char", "nchar", "varbinary"):
        return f"{ctype.upper()}({'MAX' if length == -1 else length})"
    if ctype in ("numeric", "decimal"):
        return f"{ctype.upper()}({prec}, {scale})"
    return ctype.upper()


class StructureCheckViewSet(viewsets.ViewSet):
    """Tools -> DataBase -> Structure Check (VWOBJECTS & VWOBJECTSTRUCT)."""

    @action(detail=False, methods=["get"], url_path="objects")
    def objects(self, request):
        db_type = request.query_params.get("db_type", "Master")
        try:
            with _conn_for_db_type(db_type) as conn:
                cur = conn.cursor()
                cur.execute("SELECT OBJECTNAME, OBJECTTYPE FROM VWOBJECTS WITH (NOLOCK) ORDER BY SYORDER, OBJECTNAME")
                rows = [{"name": r[0] or "", "object_type": r[1] or "", "selected": False} for r in cur.fetchall()]
            return Response({"objects": rows})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="analyze")
    def analyze(self, request):
        ser = StructureCheckAnalyzeSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        mode = d["mode"]
        db_type = d["db_type"]
        selected = [o for o in d.get("objects", []) if o.get("selected", True)]
        if mode == "Export" and not selected:
            return Response({"objects": ["Select at least one database object."]}, status=status.HTTP_400_BAD_REQUEST)

        try:
            with _conn_for_db_type(db_type) as conn:
                cur = conn.cursor()
                if mode == "Export":
                    names = [o["name"] for o in selected if o.get("name")]
                    placeholders = ", ".join(["?"] * len(names))
                    cur.execute(
                        f"SELECT OBJECTNAME, OBJECTTYPE, COLNAME, COLTYPE, COLLENGTH, XPREC, XSCALE, ISNULLABLE, CDEFAULT, SYORDER, COLORDER "
                        f"FROM VWOBJECTSTRUCT WITH (NOLOCK) WHERE OBJECTNAME IN ({placeholders}) ORDER BY SYORDER, OBJECTNAME, COLORDER",
                        names,
                    )
                    cols = [
                        {
                            "object_name": r[0] or "",
                            "object_type": r[1] or "",
                            "col_name": r[2] or "",
                            "col_type": r[3] or "",
                            "col_length": int(r[4] or 0),
                            "xprec": int(r[5] or 0),
                            "xscale": int(r[6] or 0),
                            "is_nullable": int(r[7] if r[7] is not None else 1),
                            "cdefault": int(r[8] or 0),
                        }
                        for r in cur.fetchall()
                    ]
                    grouped = {}
                    for col in cols:
                        grouped.setdefault(col["object_name"], []).append(col)

                    scripts = []
                    summary_lines = [f"Database: {db_type} | Mode: Export | Selected Objects: {len(selected)}", ""]
                    for obj in selected:
                        nm = obj.get("name", "")
                        otype = obj.get("object_type", "")
                        obj_cols = grouped.get(nm, [])
                        summary_lines.append(f"[{otype}] {nm} ({len(obj_cols)} column(s)/param(s))")
                        if otype == "TABLE" and obj_cols:
                            col_defs = [
                                f"  [{c['col_name']}] {_format_sql_type(c)} {'NULL' if c['is_nullable'] else 'NOT NULL'}"
                                for c in obj_cols
                            ]
                            scripts.append(f"-- Table: {nm}\nCREATE TABLE [dbo].[{nm}] (\n" + ",\n".join(col_defs) + "\n);\nGO")
                        elif otype in ("PROCEDURE", "VIEW"):
                            cur.execute("SELECT OBJECT_DEFINITION(OBJECT_ID(?))", [nm])
                            defn_row = cur.fetchone()
                            if defn_row and defn_row[0]:
                                scripts.append(f"-- {otype}: {nm}\n{defn_row[0].strip()}\nGO")

                    return Response(
                        {
                            "summary": "\n".join(summary_lines),
                            "scripts": "\n\n".join(scripts),
                            "schema_snapshot": cols,
                        }
                    )

                # Import mode: compare imported_schema vs live VWOBJECTSTRUCT
                imported = d.get("imported_schema") or []
                cur.execute(
                    "SELECT OBJECTNAME, OBJECTTYPE, COLNAME, COLTYPE, COLLENGTH, XPREC, XSCALE, ISNULLABLE "
                    "FROM VWOBJECTSTRUCT WITH (NOLOCK) ORDER BY OBJECTNAME, COLORDER"
                )
                live_map = {}
                for r in cur.fetchall():
                    live_map[(r[0], r[2])] = {
                        "object_type": r[1],
                        "col_type": r[3],
                        "col_length": int(r[4] or 0),
                        "xprec": int(r[5] or 0),
                        "xscale": int(r[6] or 0),
                        "is_nullable": int(r[7] if r[7] is not None else 1),
                    }

                diffs = []
                scripts = []
                live_objs = {k[0] for k in live_map}
                for item in imported:
                    obj_name = item.get("object_name", "")
                    col_name = item.get("col_name", "")
                    sql_type = _format_sql_type(item)
                    null_str = "NULL" if item.get("is_nullable", 1) else "NOT NULL"
                    if (obj_name, col_name) not in live_map:
                        if obj_name not in live_objs:
                            diffs.append(f"MISSING OBJECT/COLUMN: [{obj_name}].[{col_name}] ({sql_type})")
                        else:
                            diffs.append(f"MISSING COLUMN: [{obj_name}].[{col_name}] ({sql_type})")
                            scripts.append(f"ALTER TABLE [dbo].[{obj_name}] ADD [{col_name}] {sql_type} {null_str};\nGO")
                    else:
                        lv = live_map[(obj_name, col_name)]
                        if (lv["col_type"] or "").lower() != (item.get("col_type") or "").lower() or lv["col_length"] != int(item.get("col_length") or 0):
                            diffs.append(
                                f"TYPE MISMATCH: [{obj_name}].[{col_name}] live={_format_sql_type(lv)} vs imported={sql_type}"
                            )
                            scripts.append(f"ALTER TABLE [dbo].[{obj_name}] ALTER COLUMN [{col_name}] {sql_type} {null_str};\nGO")

                summary = (
                    f"Database: {db_type} | Mode: Import | Checked Items: {len(imported)} | Differences: {len(diffs)}\n\n"
                    + ("\n".join(diffs) if diffs else "No schema differences detected.")
                )
                return Response({"summary": summary, "scripts": "\n\n".join(scripts)})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class BackupDatabaseViewSet(viewsets.ViewSet):
    """Tools -> DataBase -> Backup Database."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT name FROM sys.databases WITH (NOLOCK) WHERE database_id > 4 ORDER BY name")
                dbs = [r[0] for r in cur.fetchall()]
                cur.execute("SELECT CAST(SERVERPROPERTY('InstanceDefaultBackupPath') AS NVARCHAR(500))")
                row = cur.fetchone()
                default_path = (row[0] or "") if row else ""
            stamp = datetime.now().strftime("%d%b%Y").upper()
            default_db = "GANESHSSRETAIL" if "GANESHSSRETAIL" in dbs else (dbs[0] if dbs else "GANESHSSRETAIL")
            return Response(
                {
                    "databases": dbs,
                    "default_database": default_db,
                    "default_path": default_path,
                    "default_file_name": f"{default_db}ON{stamp}.BAK",
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="run")
    def run_backup(self, request):
        ser = BackupDatabaseSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        db_name = d["database_name"].replace("]", "")
        bpath = (d.get("backup_path") or "").strip()
        fname = d["backup_file_name"].strip()
        try:
            with get_mas_connection() as conn:
                conn.autocommit = True
                cur = conn.cursor()
                if not bpath:
                    cur.execute("SELECT CAST(SERVERPROPERTY('InstanceDefaultBackupPath') AS NVARCHAR(500))")
                    r = cur.fetchone()
                    bpath = (r[0] or "") if r else ""
                if not bpath:
                    return Response({"backup_path": ["BackUp Path is required."]}, status=status.HTTP_400_BAD_REQUEST)
                full_target = os.path.join(bpath, fname)
                cur.execute(
                    f"BACKUP DATABASE [{db_name}] TO DISK = ? WITH INIT, NAME = ?",
                    [full_target, f"{db_name}-Full Database Backup"],
                )
            return Response({"status": "backed_up", "message": f"Backup completed: {full_target}"})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class IndexUpdationViewSet(viewsets.ViewSet):
    """Tools -> DataBase -> Index Updation."""

    @action(detail=False, methods=["post"], url_path="run")
    def run_update(self, request):
        ser = IndexUpdationRunSerializer(data=request.data or {})
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        db_type = ser.validated_data["db_type"]
        targets = []
        if db_type in ("Master", "Both"):
            targets.append(("GANESHSSRETAIL", get_mas_connection))
        if db_type in ("Transaction", "Both"):
            targets.append(("GANESHSSRETAILTRAN", get_tran_connection))

        started = time.time()
        processed = 0
        try:
            for _, conn_fn in targets:
                with conn_fn() as conn:
                    conn.autocommit = True
                    cur = conn.cursor()
                    cur.execute("SELECT name FROM sys.tables WITH (NOLOCK) WHERE is_ms_shipped = 0 ORDER BY name")
                    tables = [r[0] for r in cur.fetchall()]
                    for tbl in tables:
                        safe_tbl = tbl.replace("]", "")
                        cur.execute(f"ALTER INDEX ALL ON [dbo].[{safe_tbl}] REORGANIZE")
                        cur.execute(f"UPDATE STATISTICS [dbo].[{safe_tbl}]")
                        processed += 1
            elapsed = round(time.time() - started, 2)
            return Response(
                {
                    "status": "updated",
                    "tables_updated": processed,
                    "elapsed_seconds": elapsed,
                    "message": f"Indexes updated successfully across {processed} table(s) in {elapsed}s.",
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class OfflineCreationViewSet(viewsets.ViewSet):
    """Tools -> OffLine -> Offline Creation."""

    @action(detail=False, methods=["get"], url_path="defaults")
    def defaults(self, request):
        mas_cfg = settings.DATABASES.get("default", {})
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT CAST(@@SERVERNAME AS NVARCHAR(50))")
                row = cur.fetchone()
                srv = (row[0] if row else "") or mas_cfg.get("HOST", "")
                locations = fetch_active_locations(cur)
            return Response(
                {
                    "system_name": srv[:50],
                    "authentication": "SQL",
                    "user_name": "",
                    "password": "",
                    "locations": locations,
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _test_odbc(self, d):
        driver = settings.DATABASES.get("default", {}).get("OPTIONS", {}).get("driver", "SQL Server")
        if d["authentication"] == "Windows":
            conn_str = f"DRIVER={{{driver}}};SERVER={d['system_name']};DATABASE=GANESHSSRETAIL;Trusted_Connection=yes;"
        else:
            conn_str = (
                f"DRIVER={{{driver}}};SERVER={d['system_name']};DATABASE=GANESHSSRETAIL;"
                f"UID={d['user_name']};PWD={d['password']};"
            )
        with pyodbc.connect(conn_str, timeout=5) as c:
            c.cursor().execute("SELECT 1")

    @action(detail=False, methods=["post"], url_path="validate")
    def validate_conn(self, request):
        ser = OfflineCreationSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            self._test_odbc(ser.validated_data)
            return Response({"status": "valid", "message": "Connection validated successfully."})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=["post"], url_path="create")
    def create_offline(self, request):
        ser = OfflineCreationSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        d = ser.validated_data
        try:
            self._test_odbc(d)
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute(
                    "DECLARE @C INT=0, @E INT=0; "
                    "EXEC SPOFFLINESYSTEMMAS @MODE=0, @LOCATIONCODE=?, @NAME=?, @SHORTNAME=?, @USERID=?, "
                    "@SERVERNAME=?, @SERVERUID=?, @DBNAME=?, @SERVERPWD=?, @SERVERMODE=?, @PROTOCOL=?, "
                    "@PREFIX=?, @IPADDRESS=?, @ACTIVE=1, @CODE=@C OUT, @ERR=@E OUT; "
                    "SELECT @C;",
                    [
                        d["location_code"],
                        d["system_name"][:50],
                        d["system_name"][:25],
                        d["user_id"],
                        d["system_name"][:50],
                        d["user_name"][:50],
                        "GANESHSSRETAIL",
                        d["password"][:50],
                        d["authentication"],
                        "TCP",
                        "O",
                        d["system_name"][:50],
                    ],
                )
                code_row = cur.fetchone()
                conn.commit()
            return Response(
                {
                    "status": "created",
                    "code": int(code_row[0]) if code_row and code_row[0] else 0,
                    "message": "Offline Creation completed.",
                }
            )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class OfflineSystemMasterViewSet(viewsets.ViewSet):
    """Tools -> OffLine -> Offline System Master (MAS.OfflineSystemMas / SPOFFLINESYSTEMMAS)."""

    @action(detail=False, methods=["get"], url_path="lookups")
    def lookups(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                locations = fetch_active_locations(cur)
            return Response({"locations": locations})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def list(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("EXEC SPOFFLINESYSTEMMAS @MODE=3")
                rows = [
                    {
                        "code": int(r[0]),
                        "location_name": r[1] or "",
                        "name": r[2] or "",
                        "short_name": r[3] or "",
                        "active": bool(r[4]),
                    }
                    for r in cur.fetchall()
                ]
            return Response(rows)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def retrieve(self, request, pk=None):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("EXEC SPOFFLINESYSTEMMAS @MODE=4, @CODE=?", [int(pk)])
                r = cur.fetchone()
                if not r:
                    return Response({"error": "Not found"}, status=status.HTTP_404_NOT_FOUND)
                return Response(
                    {
                        "code": int(r[0]),
                        "location_code": int(r[1]),
                        "name": r[2] or "",
                        "short_name": r[3] or "",
                        "server_name": r[6] or "",
                        "server_uid": r[7] or "",
                        "db_name": r[8] or "",
                        "server_pwd": r[9] or "",
                        "server_mode": r[10] or "",
                        "protocol": r[11] or "",
                        "prefix": (r[13] or "").strip(),
                        "ip_address": r[14] or "",
                        "active": bool(r[18]),
                    }
                )
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _save_sp(self, d, mode, code=0):
        with get_mas_connection() as conn:
            cur = conn.cursor()
            cur.execute(
                "DECLARE @C INT=?, @E INT=0; "
                "EXEC SPOFFLINESYSTEMMAS @MODE=?, @LOCATIONCODE=?, @NAME=?, @SHORTNAME=?, @USERID=?, "
                "@SERVERNAME=?, @SERVERUID=?, @DBNAME=?, @SERVERPWD=?, @SERVERMODE=?, @PROTOCOL=?, "
                "@PREFIX=?, @IPADDRESS=?, @ACTIVE=?, @CODE=@C OUT, @ERR=@E OUT; "
                "SELECT @C;",
                [
                    code,
                    mode,
                    d["location_code"],
                    d["name"][:50],
                    (d.get("short_name") or "")[:25],
                    int(d.get("user_id") or 1),
                    (d.get("server_name") or "")[:50],
                    (d.get("server_uid") or "")[:50],
                    (d.get("db_name") or "")[:50],
                    (d.get("server_pwd") or "")[:50],
                    (d.get("server_mode") or "")[:50],
                    (d.get("protocol") or "")[:50],
                    (d.get("prefix") or "")[:1],
                    (d.get("ip_address") or "")[:50],
                    1 if d.get("active", True) else 0,
                ],
            )
            row = cur.fetchone()
            conn.commit()
            return int(row[0]) if row and row[0] else code

    def create(self, request):
        ser = OfflineSystemMasSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            new_code = self._save_sp(ser.validated_data, mode=0, code=0)
            return Response({"status": "created", "code": new_code}, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def update(self, request, pk=None):
        ser = OfflineSystemMasSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            self._save_sp(ser.validated_data, mode=1, code=int(pk))
            return Response({"status": "updated", "code": int(pk)})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def destroy(self, request, pk=None):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("DECLARE @E INT=0; EXEC SPOFFLINESYSTEMMAS @MODE=2, @CODE=?, @ERR=@E OUT;", [int(pk)])
                conn.commit()
            return Response({"status": "deleted"})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class EXEVersionViewSet(viewsets.ViewSet):
    """Tools -> EXEVersion (MAS.GeneralSetupMas.Version)."""

    @action(detail=False, methods=["get"], url_path="current")
    def current(self, request):
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("SELECT TOP 1 ISNULL(Version, '') FROM GeneralSetupMas WITH (NOLOCK)")
                row = cur.fetchone()
                version = (row[0] or "") if row else ""
            return Response({"version": version})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=["post"], url_path="save")
    def save(self, request):
        ser = EXEVersionSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)
        ver = ser.validated_data["version"].strip()[:50]
        try:
            with get_mas_connection() as conn:
                cur = conn.cursor()
                cur.execute("UPDATE GeneralSetupMas SET Version = ?", [ver])
                conn.commit()
            return Response({"status": "saved", "version": ver, "message": "Version Saved"})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
