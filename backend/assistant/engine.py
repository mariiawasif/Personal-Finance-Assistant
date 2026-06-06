"""
AI Engine — builds context from user financial data, routes to OpenAI.

Design decisions:
- Pre-aggregate data in SQL/Python, inject compact summary (~1-2K tokens) as system context
- Never dump raw transaction rows into prompt (cost + context-window risk)
- For specific queries, Django ORM filters first, then passes relevant subset
- Falls back to mock responses if OPENAI_API_KEY is not set
"""
import json
import logging
from django.conf import settings

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are a personal finance assistant. You help users understand their spending, \
track budgets, and make better financial decisions.

You have access to the user's financial data summary below. Use it to answer their questions \
accurately with specific numbers. Be concise, friendly, and actionable.

Rules:
- Always reference actual numbers from the data when available
- If asked about something not in the data, say so honestly
- Format currency as $X,XXX.XX
- When suggesting savings, be specific (e.g., "You spent $X on Y, which is Z% more than last month")
- Keep responses under 300 words unless the user asks for detail
- If the user sets a preference (e.g., "I get paid on the 1st"), acknowledge and remember it

USER'S FINANCIAL DATA:
{financial_context}

USER'S BUDGETS:
{budget_context}
"""


def build_financial_context(user):
    """Build the financial context string for the AI prompt."""
    from finance.utils import get_spending_summary
    from finance.models import Budget

    summary = get_spending_summary(user, months=6)

    # Budget info
    budgets = Budget.objects.filter(user=user, is_active=True)
    budget_info = []
    for b in budgets:
        from finance.serializers import BudgetSerializer
        data = BudgetSerializer(b).data
        pct = (data["spent_this_month"] / float(b.monthly_limit) * 100) if b.monthly_limit else 0
        budget_info.append(
            f"- {b.category}: ${data['spent_this_month']:.2f} / ${b.monthly_limit:.2f} ({pct:.0f}%)"
        )

    financial_ctx = json.dumps(summary, indent=2, default=str)
    budget_ctx = "\n".join(budget_info) if budget_info else "No budgets set."

    return financial_ctx, budget_ctx


def get_ai_response(user, message, conversation_history=None):
    """
    Send a message to the AI with the user's financial context.
    Returns the assistant's response text.
    """
    financial_ctx, budget_ctx = build_financial_context(user)

    system_msg = SYSTEM_PROMPT.format(
        financial_context=financial_ctx,
        budget_context=budget_ctx,
    )

    messages = [{"role": "system", "content": system_msg}]

    # Add conversation history (last 10 messages to control token usage)
    if conversation_history:
        messages.extend(conversation_history[-10:])

    messages.append({"role": "user", "content": message})

    # --- OpenAI call ---
    api_key = settings.OPENAI_API_KEY
    if not api_key:
        return _mock_response(message, financial_ctx)

    try:
        from openai import OpenAI
        client = OpenAI(api_key=api_key)

        response = client.chat.completions.create(
            model="gpt-4o-mini",  # Fast + cheap; upgrade to gpt-4o for complex queries
            messages=messages,
            temperature=0.3,
            max_tokens=800,
        )
        return response.choices[0].message.content

    except Exception as e:
        logger.error(f"OpenAI API error: {e}")
        return f"I'm having trouble connecting to my AI backend right now. Error: {str(e)}"


def _mock_response(message, financial_ctx):
    """Fallback mock response when no API key is configured."""
    msg_lower = message.lower()

    # Parse the financial context to provide somewhat realistic answers
    try:
        data = json.loads(financial_ctx)
        total_spent = data.get("total_spent", 0)
        categories = data.get("spending_by_category", [])
        recent = data.get("recent_transactions", [])
    except (json.JSONDecodeError, AttributeError):
        total_spent = 0
        categories = []
        recent = []

    if any(w in msg_lower for w in ["spend", "spent", "how much"]):
        cat_summary = ", ".join(
            f"{c['category']}: ${c['total']:,.2f}" for c in categories[:5]
        )
        return (
            f"Based on your transaction data, you've spent a total of **${total_spent:,.2f}** "
            f"in the recent period.\n\n"
            f"**Top categories:** {cat_summary}\n\n"
            f"Would you like me to break down a specific category or time period?"
        )

    if any(w in msg_lower for w in ["budget", "limit"]):
        return (
            "I can help you set up and track budgets! You can create budgets for specific "
            "categories like Groceries, Dining, Entertainment, etc. "
            "Go to the **Budgets** section to set limits, and I'll track your spending against them.\n\n"
            "Would you like me to suggest budget amounts based on your spending patterns?"
        )

    if any(w in msg_lower for w in ["summary", "overview", "summarize", "summarise"]):
        return (
            f"📊 **Financial Summary**\n\n"
            f"Total spending: **${total_spent:,.2f}**\n"
            f"Number of transactions: {len(recent)} (recent)\n\n"
            f"Your top spending categories are:\n"
            + "\n".join(f"- **{c['category']}**: ${c['total']:,.2f}" for c in categories[:5])
            + "\n\nWould you like tips on where you could cut back?"
        )

    if any(w in msg_lower for w in ["cut", "save", "reduce", "saving"]):
        if categories:
            top = categories[0]
            return (
                f"Looking at your spending, your biggest category is **{top['category']}** "
                f"at **${top['total']:,.2f}**.\n\n"
                f"Here are some suggestions:\n"
                f"1. Review your {top['category']} expenses for non-essential items\n"
                f"2. Set a budget limit for this category\n"
                f"3. Look for subscription services you might have forgotten about\n\n"
                f"Would you like me to identify potential recurring charges?"
            )

    return (
        "I'm your personal finance assistant! I can help you with:\n\n"
        "- 📊 **Spending analysis** — \"How much did I spend on groceries?\"\n"
        "- 💰 **Budget tracking** — \"Set a $500 budget for dining\"\n"
        "- 📈 **Financial summaries** — \"Give me an overview of my finances\"\n"
        "- ✂️ **Savings suggestions** — \"Where can I cut back?\"\n"
        "- 🔍 **Transaction lookup** — \"What was my biggest purchase?\"\n\n"
        "What would you like to know about your finances?\n\n"
        "*Note: Connect an OpenAI API key for more intelligent, context-aware responses.*"
    )
