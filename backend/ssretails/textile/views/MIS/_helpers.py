# textile/views/MIS/_helpers.py
"""Shared lookup and SQL helper utilities for MIS views."""

WHITELISTED_MASTER_TABLES = {
    "CompanyMas": "CompanyMas",
    "ProductMas": "ProductMas",
    "ItemMas": "ItemMas",
    "ItemTypeMas": "ItemTypeMas",
    "SupplierMas": "SupplierMas",
    "TaxTypeMas": "TaxTypeMas",
    "FloorMas": "FloorMas",
    "EmployeeMas": "EmployeeMas",
    "CityMas": "CityMas",
    "GroupMas": "GroupMas",
    "AgentMas": "AgentMas",
    "ItemCategoryMas1": "ItemCategoryMas1",
    "ItemCategoryMas2": "ItemCategoryMas2",
    "ItemCategoryMas3": "ItemCategoryMas3",
    "ItemCategoryMas4": "ItemCategoryMas4",
    "ItemCategoryMas5": "ItemCategoryMas5",
    "ItemCategoryMas6": "ItemCategoryMas6",
    "ItemCategoryMas7": "ItemCategoryMas7",
    "ItemCategoryMas8": "ItemCategoryMas8",
    "ItemCategoryMas9": "ItemCategoryMas9",
    "ItemCategoryMas10": "ItemCategoryMas10",
}

CATEGORY_SLOT_META = [
    (1, "brand", "Brand", "ItemCategoryMas1", "ItemCategoryCode1"),
    (2, "type", "Type", "ItemCategoryMas2", "ItemCategoryCode2"),
    (3, "style", "Style", "ItemCategoryMas3", "ItemCategoryCode3"),
    (4, "pattern", "Pattern", "ItemCategoryMas4", "ItemCategoryCode4"),
    (5, "color", "Color", "ItemCategoryMas5", "ItemCategoryCode5"),
    (6, "hsn_code", "Hsn Code", "ItemCategoryMas6", "ItemCategoryCode6"),
    (7, "floor", "Floor", "ItemCategoryMas7", "ItemCategoryCode7"),
    (8, "section", "Section", "ItemCategoryMas8", "ItemCategoryCode8"),
    (9, "section_group", "Section Group", "ItemCategoryMas9", "ItemCategoryCode9"),
    (10, "size_order", "Size Order", "ItemCategoryMas10", "ItemCategoryCode10"),
]


def fetch_active_master_rows(cur, table_name):
    """Fetch Code/Name pairs from a whitelisted master table in GANESHSSRETAIL."""
    safe_tbl = WHITELISTED_MASTER_TABLES[table_name]
    cur.execute(
        f"SELECT Code, Name FROM {safe_tbl} WITH (NOLOCK) "
        f"WHERE ISNULL(Active, 1) = 1 ORDER BY Name"
    )
    return [{"Code": r[0], "Name": r[1] or ""} for r in cur.fetchall()]


def fetch_active_locations(cur):
    """Fetch active locations via SPLOCATIONMAS @MODE=3."""
    cur.execute("EXEC SPLOCATIONMAS @MODE=3")
    return [
        {"Code": r[0], "Name": r[1] or "", "ShortName": r[2] or "", "Active": bool(r[4])}
        for r in cur.fetchall()
        if bool(r[4])
    ]


def fetch_all_category_lookups(cur):
    """Fetch all 10 ItemCategoryMas lookup lists keyed by slot slug."""
    result = {}
    for _, key, _, table_name, _ in CATEGORY_SLOT_META:
        result[key] = fetch_active_master_rows(cur, table_name)
    return result


def price_range_case_sql(expr):
    """Build standardized price-range bucket SQL CASE expression for CP/SP ranges."""
    val = f"ISNULL({expr}, 0)"
    return (
        f"CASE "
        f"WHEN {val} <= 250 THEN '0 - 250' "
        f"WHEN {val} <= 500 THEN '251 - 500' "
        f"WHEN {val} <= 1000 THEN '501 - 1000' "
        f"WHEN {val} <= 2000 THEN '1001 - 2000' "
        f"WHEN {val} <= 5000 THEN '2001 - 5000' "
        f"ELSE '5000+' END"
    )
