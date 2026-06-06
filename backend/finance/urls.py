from django.urls import path
from . import views

urlpatterns = [
    path("my-transactions/", views.TransactionListCreateView.as_view(), name="my-transactions"),
    path("my-transactions/<int:pk>/", views.TransactionDetailView.as_view(), name="my-transaction-detail"),
    path("my-transactions/upload/", views.TransactionUploadView.as_view(), name="my-transactions-upload"),
    path("my-transactions/summary/", views.TransactionSummaryView.as_view(), name="my-transactions-summary"),
    path("my-budgets/", views.BudgetListCreateView.as_view(), name="my-budgets"),
    path("my-budgets/<int:pk>/", views.BudgetDetailView.as_view(), name="my-budget-detail"),
]
