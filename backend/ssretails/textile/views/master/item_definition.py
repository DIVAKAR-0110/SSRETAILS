# textile/views/master/item_definition.py
from rest_framework import viewsets, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from django.db import transaction
from textile.utils import StoredProcedureMasterViewSetMixin, execute_master_sp

from textile.models import (
    ItemCategoryMas1, ItemCategoryMas2, ItemCategoryMas3, ItemCategoryMas4,
    ItemCategoryMas5, ItemCategoryMas6, ItemCategoryMas7, ItemCategoryMas8,
    ItemCategoryMas9, ItemCategoryMas10, ProductMas, ProductCategoryValuesMas,
    ItemMas, UomMas, ItemTypeMas, CommodityCodeMas, ProductRolMas
)
from textile.serializers import (
    BrandSerializer, TypeSerializer, StyleSerializer, PatternSerializer,
    ColorSerializer, HsnCodeSerializer, FloorsSerializer, SectionSerializer,
    SectionGroupSerializer, SizeOrderSerializer, ProductMiniSerializer,
    ProductCategoryValuesSerializer, ItemSerializer, UomSerializer,
    ItemTypeSerializer, ProductSerializer, CommodityCodeSerializer,
    ProductRolSerializer
)


class BaseCategoryViewSet(StoredProcedureMasterViewSetMixin, viewsets.ModelViewSet):
    permission_classes = [AllowAny]
    category_code = None

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if self.category_code:
            linked_count = ProductCategoryValuesMas.objects.filter(
                item_category_code=self.category_code,
                item_category_value_code=instance.id
            ).count()
            if linked_count > 0:
                return Response(
                    {"detail": f"Cannot delete '{instance.name}' because it is currently linked to {linked_count} product(s) in ProductCategoryValuesMas."},
                    status=status.HTTP_400_BAD_REQUEST
                )
        if self.stored_proc_name:
            execute_master_sp(self.stored_proc_name, mode=2, code=instance.pk)
            return Response(status=status.HTTP_204_NO_CONTENT)
        return super().destroy(request, *args, **kwargs)


class BrandViewSet(BaseCategoryViewSet):
    stored_proc_name = "SPITEMCATEGORYMAS1"
    queryset = ItemCategoryMas1.objects.all().order_by('name')
    serializer_class = BrandSerializer
    category_code = 1


class TypeViewSet(BaseCategoryViewSet):
    stored_proc_name = "SPITEMCATEGORYMAS2"
    queryset = ItemCategoryMas2.objects.all().order_by('name')
    serializer_class = TypeSerializer
    category_code = 2


class StyleViewSet(BaseCategoryViewSet):
    stored_proc_name = "SPITEMCATEGORYMAS3"
    queryset = ItemCategoryMas3.objects.all().order_by('name')
    serializer_class = StyleSerializer
    category_code = 3


class PatternViewSet(BaseCategoryViewSet):
    stored_proc_name = "SPITEMCATEGORYMAS4"
    queryset = ItemCategoryMas4.objects.all().order_by('name')
    serializer_class = PatternSerializer
    category_code = 4


class ColorViewSet(BaseCategoryViewSet):
    stored_proc_name = "SPITEMCATEGORYMAS5"
    queryset = ItemCategoryMas5.objects.all().order_by('name')
    serializer_class = ColorSerializer
    category_code = 5


class HsnCodeViewSet(BaseCategoryViewSet):
    stored_proc_name = "SPITEMCATEGORYMAS6"
    queryset = ItemCategoryMas6.objects.all().order_by('name')
    serializer_class = HsnCodeSerializer
    category_code = 6


class FloorsViewSet(BaseCategoryViewSet):
    stored_proc_name = "SPITEMCATEGORYMAS7"
    queryset = ItemCategoryMas7.objects.all().order_by('name')
    serializer_class = FloorsSerializer
    category_code = 7


class SectionViewSet(BaseCategoryViewSet):
    stored_proc_name = "SPITEMCATEGORYMAS8"
    queryset = ItemCategoryMas8.objects.all().order_by('name')
    serializer_class = SectionSerializer
    category_code = 8


class SectionGroupViewSet(BaseCategoryViewSet):
    stored_proc_name = "SPITEMCATEGORYMAS9"
    queryset = ItemCategoryMas9.objects.all().order_by('name')
    serializer_class = SectionGroupSerializer
    category_code = 9


class SizeOrderViewSet(BaseCategoryViewSet):
    stored_proc_name = "SPITEMCATEGORYMAS10"
    queryset = ItemCategoryMas10.objects.all().order_by('name')
    serializer_class = SizeOrderSerializer
    category_code = 10


# =========================================================================
# Item, UOM, ItemType, Product ViewSets
# =========================================================================

class ItemMasViewSet(StoredProcedureMasterViewSetMixin, viewsets.ModelViewSet):
    stored_proc_name = "SPITEMMAS"
    queryset = ItemMas.objects.all().order_by('name')
    serializer_class = ItemSerializer
    permission_classes = [AllowAny]

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        linked_products = ProductMas.objects.filter(item_code=instance.id).count()
        if linked_products > 0:
            return Response(
                {"detail": f"Cannot delete '{instance.name}' because it is linked to {linked_products} product(s)."},
                status=status.HTTP_400_BAD_REQUEST
            )
        execute_master_sp(self.stored_proc_name, mode=2, code=instance.pk)
        return Response(status=status.HTTP_204_NO_CONTENT)


class UomMasViewSet(StoredProcedureMasterViewSetMixin, viewsets.ModelViewSet):
    stored_proc_name = "SPUOMMAS"
    queryset = UomMas.objects.all().order_by('name')
    serializer_class = UomSerializer
    permission_classes = [AllowAny]

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        linked_products = ProductMas.objects.filter(
            base_uom_code=instance.id
        ).count() + ProductMas.objects.filter(
            purchase_uom_code=instance.id
        ).count() + ProductMas.objects.filter(
            sales_uom_code=instance.id
        ).count()
        if linked_products > 0:
            return Response(
                {"detail": f"Cannot delete '{instance.name}' because it is used as UOM in {linked_products} product reference(s)."},
                status=status.HTTP_400_BAD_REQUEST
            )
        execute_master_sp(self.stored_proc_name, mode=2, code=instance.pk)
        return Response(status=status.HTTP_204_NO_CONTENT)


class ItemTypeMasViewSet(StoredProcedureMasterViewSetMixin, viewsets.ModelViewSet):
    stored_proc_name = "SPSUPPLIERITEMTYPEMAS"
    queryset = ItemTypeMas.objects.all().order_by('name')
    serializer_class = ItemTypeSerializer
    permission_classes = [AllowAny]

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        linked_products = ProductMas.objects.filter(item_type_code=instance.id).count()
        if linked_products > 0:
            return Response(
                {"detail": f"Cannot delete '{instance.name}' because it is linked to {linked_products} product(s)."},
                status=status.HTTP_400_BAD_REQUEST
            )
        return super().destroy(request, *args, **kwargs)


class ProductMasViewSet(StoredProcedureMasterViewSetMixin, viewsets.ModelViewSet):
    stored_proc_name = "SPPRODUCTMAS"
    queryset = ProductMas.objects.all().order_by('name')
    serializer_class = ProductSerializer
    permission_classes = [AllowAny]

    def _fetch_children(self, product_id):
        from textile.views.Reports.combine_reports import get_mas_connection, to_dec

        res = {
            "category_values": [],
            "category_mas": [],
            "fixed_codes": [],
            "margins": [],
            "companies": [],
            "incentives": [],
            "uom_conversions": [],
            "taxes": [],
        }
        with get_mas_connection() as conn:
            cur = conn.cursor()
            cur.execute("EXEC SPPRODUCTCATEGORYVALUESMAS @MODE=1, @PRODUCTCODE=?", [product_id])
            res["category_values"] = [
                {
                    "item_category_code": int(r[0]),
                    "item_category_value_code": int(r[1]),
                    "is_default": bool(r[2]),
                }
                for r in cur.fetchall()
            ]
            cur.execute("EXEC SPPRODUCTCATEGORYMAS @MODE=1, @PRODUCTCODE=?", [product_id])
            res["category_mas"] = [
                {
                    "item_category_code": int(r[0]),
                    "item_category_name": r[1] or "",
                    "default_value_code": int(r[2] or 0),
                }
                for r in cur.fetchall()
            ]
            cur.execute("EXEC SPPRODUCTFIXEDCODEMAS @MODE=1, @PRODUCTCODE=?", [product_id])
            res["fixed_codes"] = [
                {
                    "barcode": r[0] or "",
                    **{f"category_code{i}": int(r[i] or 0) for i in range(1, 11)},
                    "rate": float(to_dec(r[11])),
                    "tax_type_code": int(r[12] or 0),
                    "mrp": float(to_dec(r[13])),
                    "land_cost": float(to_dec(r[14])),
                    "sal_rate": float(to_dec(r[15])),
                    "image_path": r[16] or "",
                    "uom_code": int(r[17] or 0),
                }
                for r in cur.fetchall()
            ]
            cur.execute("EXEC SPPRODUCTMARGINSETUPMAS @MODE=1, @PRODUCTCODE=?", [product_id])
            res["margins"] = [
                {
                    "range_from": float(to_dec(r[0])),
                    "range_to": float(to_dec(r[1])),
                    "margin": float(to_dec(r[2])),
                    "markup": bool(r[3]),
                }
                for r in cur.fetchall()
            ]
            cur.execute("EXEC SPPRODUCTCOMPANYMAS @MODE=1, @PRODUCTCODE=?", [product_id])
            res["companies"] = [
                {"company_code": int(r[0] or 0), "rack_ref_no": r[1] or ""}
                for r in cur.fetchall()
            ]
            cur.execute("EXEC SPPRODUCTINCENTIVEMAS @MODE=1, @PRODUCTCODE=?", [product_id])
            res["incentives"] = [
                {
                    "range_from": float(to_dec(r[0])),
                    "range_to": float(to_dec(r[1])),
                    "incentive_percentage": float(to_dec(r[2])),
                    "incentive_amount": float(to_dec(r[3])),
                }
                for r in cur.fetchall()
            ]
            cur.execute("EXEC SPPRODUCTUOMCONVERSIONMAS @MODE=1, @PRODUCTCODE=?", [product_id])
            res["uom_conversions"] = [
                {
                    "uom_code": int(r[0] or 0),
                    "conversion_uom_code": int(r[1] or 0),
                    "conversion_symbol": (r[2] or "").strip(),
                    "factor": float(to_dec(r[3])),
                }
                for r in cur.fetchall()
            ]
            cur.execute("EXEC SPPRODUCTTAXMAS @MODE=1, @PRODUCTCODE=?", [product_id])
            res["taxes"] = [
                {
                    "entry_type": r[0] or "PURCHASE TAX",
                    "range_from": float(to_dec(r[2])),
                    "range_to": float(to_dec(r[3])),
                    "tax_type_code": int(r[4] or 0),
                    "tax_percentage": float(to_dec(r[5])),
                    "on_item_value_percentage": float(to_dec(r[6])),
                    "secondary_tax_code": int(r[7] or 0),
                    "secondary_tax_percentage": float(to_dec(r[8])),
                    "secondary_tax_on": int(r[9] or 0),
                    "third_level_tax_code": int(r[10] or 0),
                    "third_level_tax_percentage": float(to_dec(r[11])),
                    "third_level_tax_on": int(r[12] or 0),
                    "print_tax_type_code": int(r[13] or 0),
                    "secondary_print_tax_type_code": int(r[14] or 0),
                    "third_level_print_tax_type_code": int(r[15] or 0),
                    "commodity_code": int(r[16] or 0),
                }
                for r in cur.fetchall()
            ]
        return res

    def _sync_children(self, product_id, d):
        from textile.views.Reports.combine_reports import get_mas_connection

        with get_mas_connection() as conn:
            cur = conn.cursor()
            cur.execute(
                "UPDATE ProductMas SET ImageName=?, CompanyDepend=?, IncentiveQtyBased=? WHERE Code=?",
                [
                    (d.get("image_name") or "")[:50],
                    1 if d.get("company_depend") else 0,
                    1 if d.get("incentive_qty_based") else 0,
                    product_id,
                ],
            )
            if d.get("incentive_qty_based"):
                loc_code = int(d.get("location_code") or 4)
                cur.execute(
                    "DELETE FROM LocationBasedIncentiveMas WHERE ProductCode=? AND EntryType='P' AND LocationCode=?",
                    [product_id, loc_code],
                )
                cur.execute(
                    "INSERT INTO LocationBasedIncentiveMas (ProductCode, LocationCode, EntryType, IncentiveQtyBased, EmployeeCode, RangeFrom, RangeTo, IncentivePercentage, IncentiveAmount) "
                    "VALUES (?, ?, 'P', 1, 0, 0, 0, ?, ?)",
                    [product_id, loc_code, float(d.get("incentive_percentage") or 0), float(d.get("incentive_amount") or 0)],
                )
            cur.execute("DELETE FROM ProductIncentiveMas WHERE ProductCode=?", [product_id])

            for cm in d.get("category_mas") or []:
                cur.execute(
                    "DECLARE @E INT=0; EXEC SPPRODUCTCATEGORYMAS @MODE=0, @PRODUCTCODE=?, @ITEMCATEGORYCODE=?, @ITEMCATEGORYNAME=?, @DEFAULTVALUECODE=?, @ERR=@E OUT;",
                    [product_id, int(cm.get("item_category_code") or 0), (cm.get("item_category_name") or "")[:50], int(cm.get("default_value_code") or 0)],
                )

            for cv in d.get("category_values") or []:
                cat_c = int(cv.get("item_category_code") or cv.get("category_code") or 0)
                val_c = int(cv.get("item_category_value_code") or cv.get("value_code") or 0)
                if cat_c and val_c:
                    cur.execute(
                        "DECLARE @E INT=0; EXEC SPPRODUCTCATEGORYVALUESMAS @MODE=0, @PRODUCTCODE=?, @ITEMCATEGORYCODE=?, @ITEMCATEGORYVALUESCODE=?, @ISDEFAULT=?, @ERR=@E OUT;",
                        [product_id, cat_c, val_c, 1 if cv.get("is_default") else 0],
                    )

            for fc in d.get("fixed_codes") or []:
                if not (fc.get("barcode") or "").strip():
                    continue
                cats = [int(fc.get(f"category_code{i}") or 0) for i in range(1, 11)]
                cur.execute(
                    "DECLARE @E INT=0; EXEC SPPRODUCTFIXEDCODEMAS @MODE=0, @PRODUCTCODE=?, @BARCODE=?, "
                    "@CATEGORYCODE1=?, @CATEGORYCODE2=?, @CATEGORYCODE3=?, @CATEGORYCODE4=?, @CATEGORYCODE5=?, "
                    "@CATEGORYCODE6=?, @CATEGORYCODE7=?, @CATEGORYCODE8=?, @CATEGORYCODE9=?, @CATEGORYCODE10=?, "
                    "@RATE=?, @TAXTYPECODE=?, @MRP=?, @LANDCOST=?, @SALRATE=?, @IMAGEPATH=?, @UOMCODE=?, @ERR=@E OUT;",
                    [
                        product_id,
                        fc["barcode"][:50],
                        *cats,
                        float(fc.get("rate") or 0),
                        int(fc.get("tax_type_code") or 0),
                        float(fc.get("mrp") or 0),
                        float(fc.get("land_cost") or 0),
                        float(fc.get("sal_rate") or 0),
                        (fc.get("image_path") or "")[:50],
                        int(fc.get("uom_code") or 0),
                    ],
                )

            if d.get("margin_setup_reqd"):
                for mg in d.get("margins") or []:
                    cur.execute(
                        "DECLARE @E INT=0; EXEC SPPRODUCTMARGINSETUPMAS @MODE=0, @PRODUCTCODE=?, @RANGEFROM=?, @RANGETO=?, @MARGIN=?, @MARKUP=?, @ERR=@E OUT;",
                        [product_id, float(mg.get("range_from") or 0), float(mg.get("range_to") or 0), float(mg.get("margin") or 0), 1 if mg.get("markup") else 0],
                    )

            for cp in d.get("companies") or []:
                if int(cp.get("company_code") or 0) > 0:
                    cur.execute(
                        "DECLARE @E INT=0; EXEC SPPRODUCTCOMPANYMAS @MODE=0, @PRODUCTCODE=?, @COMPANYCODE=?, @RACKREFNO=?, @ERR=@E OUT;",
                        [product_id, int(cp["company_code"]), (cp.get("rack_ref_no") or "")[:50]],
                    )

            for inc in d.get("incentives") or []:
                cur.execute(
                    "DECLARE @E INT=0; EXEC SPPRODUCTINCENTIVEMAS @MODE=0, @PRODUCTCODE=?, @RANGEFROM=?, @RANGETO=?, @INCENTIVEPERCENTAGE=?, @INCENTIVEAMOUNT=?, @ERR=@E OUT;",
                    [product_id, float(inc.get("range_from") or 0), float(inc.get("range_to") or 0), float(inc.get("incentive_percentage") or 0), float(inc.get("incentive_amount") or 0)],
                )

            if d.get("unit_conversion"):
                for u in d.get("uom_conversions") or []:
                    if int(u.get("uom_code") or 0) > 0 and int(u.get("conversion_uom_code") or 0) > 0:
                        cur.execute(
                            "DECLARE @E INT=0; EXEC SPPRODUCTUOMCONVERSIONMAS @MODE=0, @PRODUCTCODE=?, @UOMCODE=?, @CONVERSIONUOMCODE=?, @CONVERSIONSYMBOL=?, @FACTOR=?, @ERR=@E OUT;",
                            [product_id, int(u["uom_code"]), int(u["conversion_uom_code"]), (u.get("conversion_symbol") or "")[:10], float(u.get("factor") or 0)],
                        )

            for tx in d.get("taxes") or []:
                if (tx.get("entry_type") or "").strip():
                    cur.execute(
                        "DECLARE @E INT=0; EXEC SPPRODUCTTAXMAS @MODE=0, @PRODUCTCODE=?, @ENTRYTYPE=?, @RANGEFROM=?, @RANGETO=?, "
                        "@TAXTYPECODE=?, @TAXPERCENTAGE=?, @ONITEMVALUEPERCENTAGE=?, @SECONDARYTAXCODE=?, @SECONDARYTAXPERCENTAGE=?, "
                        "@SECONDARYTAXON=?, @THIRDLEVELTAXCODE=?, @THIRDLEVELTAXPERCENTAGE=?, @THIRDLEVELTAXON=?, "
                        "@PRINTTAXTYPECODE=?, @SECONDARYPRINTTAXTYPECODE=?, @THIRDLEVELPRINTTAXTYPECODE=?, @COMMODITYCODE=?, @ERR=@E OUT;",
                        [
                            product_id,
                            tx["entry_type"][:25],
                            float(tx.get("range_from") or 0),
                            float(tx.get("range_to") or 0),
                            int(tx.get("tax_type_code") or 0),
                            float(tx.get("tax_percentage") or 0),
                            float(tx.get("on_item_value_percentage") or 0),
                            int(tx.get("secondary_tax_code") or 0),
                            float(tx.get("secondary_tax_percentage") or 0),
                            int(tx.get("secondary_tax_on") or 0),
                            int(tx.get("third_level_tax_code") or 0),
                            float(tx.get("third_level_tax_percentage") or 0),
                            int(tx.get("third_level_tax_on") or 0),
                            int(tx.get("print_tax_type_code") or 0),
                            int(tx.get("secondary_print_tax_type_code") or 0),
                            int(tx.get("third_level_print_tax_type_code") or 0),
                            int(tx.get("commodity_code") or 0),
                        ],
                    )
            conn.commit()

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        data = dict(self.get_serializer(instance).data)
        data.update(self._fetch_children(instance.id))
        return Response(data)

    def _enforce_fabric_unique_barcode(self, validated_data):
        it_code = validated_data.get("item_type_code")
        if not it_code:
            return
        try:
            with connections['default'].cursor() as cur:
                cur.execute(
                    "SELECT Name FROM GANESHSSRETAIL.dbo.ItemTypeMas WITH (NOLOCK) WHERE Code = %s",
                    [int(it_code)],
                )
                row = cur.fetchone()
                if row and (row[0] or "").strip().upper() == "TEXTILE-FABRIC":
                    validated_data["barcode_type"] = "Unique"
        except Exception:
            pass

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self._enforce_fabric_unique_barcode(serializer.validated_data)
        raw_payload = dict(serializer.validated_data)
        # Avoid SPPRODUCTMAS identity insert bug on LocationBasedIncentiveMas; sync cleanly in _sync_children
        serializer.validated_data["incentive_qty_based"] = False
        self.perform_create(serializer)
        self._sync_children(serializer.instance.id, raw_payload)
        serializer.instance.refresh_from_db()
        headers = self.get_success_headers(serializer.data)
        data = dict(self.get_serializer(serializer.instance).data)
        data.update(self._fetch_children(serializer.instance.id))
        return Response(data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self._enforce_fabric_unique_barcode(serializer.validated_data)
        raw_payload = dict(serializer.validated_data)
        serializer.validated_data["incentive_qty_based"] = False
        self.perform_update(serializer)
        self._sync_children(instance.id, raw_payload)
        instance.refresh_from_db()
        data = dict(self.get_serializer(instance).data)
        data.update(self._fetch_children(instance.id))
        return Response(data)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        with transaction.atomic():
            ProductCategoryValuesMas.objects.filter(product_code=instance.id).delete()
            execute_master_sp(self.stored_proc_name, mode=2, code=instance.pk)
        return Response(status=status.HTTP_204_NO_CONTENT)


class CommodityCodeMasViewSet(StoredProcedureMasterViewSetMixin, viewsets.ModelViewSet):
    stored_proc_name = "SPCOMMODITYCODEMAS"
    queryset = CommodityCodeMas.objects.all().order_by('name')
    serializer_class = CommodityCodeSerializer
    permission_classes = [AllowAny]


class ProductRolMasViewSet(StoredProcedureMasterViewSetMixin, viewsets.ModelViewSet):
    stored_proc_name = "SPPRODUCTROLMAS"
    queryset = ProductRolMas.objects.all().order_by('-id')
    serializer_class = ProductRolSerializer
    permission_classes = [AllowAny]



# =========================================================================
# Additional Category / Product helper endpoints
# =========================================================================

@api_view(["GET"])
@permission_classes([AllowAny])
def active_products_list(request):
    products = ProductMas.objects.filter(active=True).order_by("name")
    serializer = ProductMiniSerializer(products, many=True)
    return Response(serializer.data)


@api_view(["GET", "POST"])
@permission_classes([AllowAny])
def category_product_mappings_view(request):
    if request.method == "GET":
        category_id = request.query_params.get("category_id")
        value_id = request.query_params.get("value_id")
        if not category_id or not value_id:
            return Response(
                {"detail": "Both category_id and value_id are required query parameters."},
                status=status.HTTP_400_BAD_REQUEST
            )
        mappings = ProductCategoryValuesMas.objects.filter(
            item_category_code=category_id,
            item_category_value_code=value_id
        ).values("product_code", "is_default")
        mapping_dict = {
            m["product_code"]: {"select": True, "is_default": bool(m["is_default"])}
            for m in mappings
        }
        return Response(mapping_dict)

    elif request.method == "POST":
        data = request.data
        category_id = data.get("category_id")
        value_id = data.get("value_id")
        mappings = data.get("mappings", [])

        if not category_id or not value_id:
            return Response(
                {"detail": "Both category_id and value_id are required in request body."},
                status=status.HTTP_400_BAD_REQUEST
            )

        with transaction.atomic():
            for m in mappings:
                p_code = m.get("product_code") or m.get("id")
                selected = m.get("select", False)
                is_default = m.get("is_default", False)
                if not p_code:
                    continue
                if selected:
                    ProductCategoryValuesMas.objects.update_or_create(
                        product_code=p_code,
                        item_category_code=category_id,
                        item_category_value_code=value_id,
                        defaults={"is_default": bool(is_default)}
                    )
                else:
                    ProductCategoryValuesMas.objects.filter(
                        product_code=p_code,
                        item_category_code=category_id,
                        item_category_value_code=value_id
                    ).delete()

        return Response({"status": "success", "message": "Product mappings synchronized successfully."})
