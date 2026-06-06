import csv
import io
from datetime import datetime
from decimal import Decimal, InvalidOperation


def parse_csv_transactions(file_obj, user):
    """
    Parse an uploaded CSV file and return a list of Transaction instances.

    Expected CSV columns (flexible header matching):
        date, description, amount, type/transaction_type, category, merchant

    Returns (transactions_list, errors_list).
    """
    from .models import Transaction

    content = file_obj.read().decode("utf-8-sig")  # handle BOM
    reader = csv.DictReader(io.StringIO(content))

    # Normalise headers to lowercase, strip whitespace
    if reader.fieldnames:
        reader.fieldnames = [h.strip().lower().replace(" ", "_") for h in reader.fieldnames]

    transactions = []
    errors = []

    for row_num, row in enumerate(reader, start=2):  # row 1 is header
        try:
            # --- Date ---
            date_str = (row.get("date") or "").strip()
            date_val = None
            for fmt in ("%Y-%m-%d", "%m/%d/%Y", "%d/%m/%Y", "%m-%d-%Y"):
                try:
                    date_val = datetime.strptime(date_str, fmt).date()
                    break
                except ValueError:
                    continue
            if date_val is None:
                errors.append(f"Row {row_num}: invalid date '{date_str}'")
                continue

            # --- Amount ---
            amount_str = (row.get("amount") or "0").strip().replace(",", "").replace("$", "")
            try:
                amount = abs(Decimal(amount_str))
            except InvalidOperation:
                errors.append(f"Row {row_num}: invalid amount '{amount_str}'")
                continue

            # --- Type ---
            raw_type = (row.get("type") or row.get("transaction_type") or "debit").strip().lower()
            tx_type = "credit" if raw_type in ("credit", "income", "deposit") else "debit"

            # --- Other fields ---
            description = (row.get("description") or row.get("desc") or "").strip()
            category = (row.get("category") or "Uncategorized").strip()
            merchant = (row.get("merchant") or "").strip()

            if not description:
                description = merchant or f"Transaction on {date_val}"

            transactions.append(
                Transaction(
                    user=user,
                    date=date_val,
                    description=description,
                    amount=amount,
                    transaction_type=tx_type,
                    category=category,
                    merchant=merchant,
                )
            )

        except Exception as e:
            errors.append(f"Row {row_num}: {str(e)}")

    return transactions, errors


def get_spending_summary(user, months=3):
    """
    Build an aggregated spending summary for the AI context.
    Returns a compact dict suitable for injection into a prompt.
    """
    from django.db.models import Sum, Count, Avg
    from django.db.models.functions import TruncMonth
    from django.utils import timezone
    from .models import Transaction

    now = timezone.now().date()
    start_date = now.replace(day=1)
    # Go back N months
    for _ in range(months - 1):
        start_date = (start_date.replace(day=1) - timezone.timedelta(days=1)).replace(day=1)

    txns = Transaction.objects.filter(
        user=user,
        date__gte=start_date,
        transaction_type="debit",
    )

    # By category
    by_category = list(
        txns.values("category")
        .annotate(total=Sum("amount"), count=Count("id"))
        .order_by("-total")
    )

    # By month
    by_month = list(
        txns.annotate(month=TruncMonth("date"))
        .values("month")
        .annotate(total=Sum("amount"), count=Count("id"))
        .order_by("month")
    )

    # Top merchants
    top_merchants = list(
        txns.exclude(merchant="")
        .values("merchant")
        .annotate(total=Sum("amount"), count=Count("id"))
        .order_by("-total")[:10]
    )

    # Overall stats
    total_spent = sum(c["total"] for c in by_category) if by_category else 0
    total_income = Transaction.objects.filter(
        user=user, date__gte=start_date, transaction_type="credit"
    ).aggregate(total=Sum("amount"))["total"] or 0

    # Recent transactions (last 20)
    recent = list(
        Transaction.objects.filter(user=user)
        .order_by("-date")[:20]
        .values("date", "description", "amount", "category", "transaction_type")
    )

    # Format for readability
    for item in by_month:
        item["month"] = item["month"].strftime("%Y-%m")
        item["total"] = float(item["total"])

    for item in by_category:
        item["total"] = float(item["total"])

    for item in top_merchants:
        item["total"] = float(item["total"])

    for item in recent:
        item["date"] = item["date"].strftime("%Y-%m-%d")
        item["amount"] = float(item["amount"])

    return {
        "period": f"{start_date} to {now}",
        "total_spent": float(total_spent),
        "total_income": float(total_income),
        "spending_by_category": by_category,
        "spending_by_month": by_month,
        "top_merchants": top_merchants,
        "recent_transactions": recent,
        "transaction_count": txns.count(),
    }
