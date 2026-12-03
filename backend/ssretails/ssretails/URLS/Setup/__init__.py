from .general import urlpatterns as general_urlpatterns
from .purchase import urlpatterns as purchase_urlpatterns
from .sales import urlpatterns as sales_urlpatterns
from .misc import urlpatterns as misc_urlpatterns

urlpatterns = general_urlpatterns + purchase_urlpatterns + sales_urlpatterns + misc_urlpatterns

__all__ = ["urlpatterns"]
