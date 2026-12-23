"""Small API error type: handlers in app.py turn it into {error, code} JSON."""


class ApiError(Exception):
    def __init__(self, status=400, message="Something went wrong.", code="bad_request"):
        super().__init__(message)
        self.status = status
        self.message = message
        self.code = code
