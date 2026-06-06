from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .engine import get_ai_response


class ChatView(APIView):
    """
    POST /api/my-assistant/chat/

    Body: { "message": "...", "history": [ { "role": "user"|"assistant", "content": "..." }, ... ] }
    Response: { "response": "..." }
    """

    def post(self, request):
        message = request.data.get("message", "").strip()
        if not message:
            return Response(
                {"detail": "Message is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        history = request.data.get("history", [])
        # Validate history format
        clean_history = []
        for h in history:
            if isinstance(h, dict) and h.get("role") in ("user", "assistant") and h.get("content"):
                clean_history.append({"role": h["role"], "content": h["content"]})

        response_text = get_ai_response(
            user=request.user,
            message=message,
            conversation_history=clean_history,
        )

        return Response({"response": response_text})
