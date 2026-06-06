from django.contrib import admin
from .models import Transaction, Budget


@admin.register(Transaction)
class TransactionAdmin(admin.ModelAdmin):
    list_display = ("date", "user", "description", "amount", "transaction_type", "category")
    list_filter = ("transaction_type", "category", "date")
    search_fields = ("description", "merchant", "category")
    date_hierarchy = "date"


@admin.register(Budget)
class BudgetAdmin(admin.ModelAdmin):
    list_display = ("user", "category", "monthly_limit", "is_active")
    list_filter = ("is_active",)
