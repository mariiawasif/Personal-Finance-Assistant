import json
from django.db.models import Sum
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser
from rest_framework.views import APIView

from .models import Transaction, Budget
from .serializers import TransactionSerializer, BudgetSerializer
from .utils import parse_csv_transactions, get_spending_summary


# ---------------------------------------------------------------------------
# Transactions
# ---------------------------------------------------------------------------
class TransactionListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/my-transactions/"""
    serializer_class = TransactionSerializer

    def get_queryset(self):
        qs = Transaction.objects.filter(user=self.request.user)
        # Optional filters
        category = self.request.query_params.get("category")
        if category:
            qs = qs.filter(category__iexact=category)
        month = self.request.query_params.get("month")  # e.g. 2024-03
        if month:
            try:
                year, m = month.split("-")
                qs = qs.filter(date__year=int(year), date__month=int(m))
            except (ValueError, AttributeError):
                pass
        return qs


class TransactionDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PUT/DELETE /api/my-transactions/<id>/"""
    serializer_class = TransactionSerializer

    def get_queryset(self):
        return Transaction.objects.filter(user=self.request.user)


class TransactionUploadView(APIView):
    """POST /api/my-transactions/upload/ — bulk CSV import."""
    parser_classes = [MultiPartParser]

    def post(self, request):
        file = request.FILES.get("file")
        if not file:
            return Response(
                {"detail": "No file provided."}, status=status.HTTP_400_BAD_REQUEST
            )
        if not file.name.endswith(".csv"):
            return Response(
                {"detail": "Only CSV files are supported."}, status=status.HTTP_400_BAD_REQUEST
            )

        transactions, errors = parse_csv_transactions(file, request.user)

        if transactions:
            Transaction.objects.bulk_create(transactions, ignore_conflicts=False)

        return Response({
            "imported": len(transactions),
            "errors": errors[:20],  # cap error reporting
            "total_errors": len(errors),
        }, status=status.HTTP_201_CREATED)


class TransactionSummaryView(APIView):
    """GET /api/my-transactions/summary/ — aggregated spending data."""

    def get(self, request):
        months = int(request.query_params.get("months", 3))
        months = min(months, 24)  # safety cap
        summary = get_spending_summary(request.user, months=months)
        return Response(summary)


# ---------------------------------------------------------------------------
# Budgets
# ---------------------------------------------------------------------------
class BudgetListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/my-budgets/"""
    serializer_class = BudgetSerializer

    def get_queryset(self):
        return Budget.objects.filter(user=self.request.user, is_active=True)


class BudgetDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PUT/DELETE /api/my-budgets/<id>/"""
    serializer_class = BudgetSerializer

    def get_queryset(self):
        return Budget.objects.filter(user=self.request.user)
