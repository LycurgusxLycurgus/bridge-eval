```python
import re

_EMAIL = re.compile(r"[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+")

def is_valid_email(address: str) -> bool:
    """Return True if address has the shape of an ordinary internet email address."""
    return _EMAIL.fullmatch(address) is not None
```

I assumed Python and a typical use such as a signup form. The function requires one `@`, no whitespace, and a domain made of at least two non-empty parts separated by dots.

| Input | Result |
|---|---|
| `ana+news@example.co.uk` | `True` |
| `josé@correo.es` | `True` |
| `ana@localhost` | `False` |
| `ana@example..com` | `False` |
| `ana@@example.com` | `False` |
| `" ana@example.com "` | `False` (strip it first if it comes from a form) |

**Limits:** this is deliberately looser than the full email standard. It lets through some bad addresses, such as `a..b@example.com`, and rejects rare legal ones, such as quoted names containing spaces. No pattern can tell whether a mailbox exists, so if that matters, send a confirmation link.

I haven't run the code; the results in the table come from reading the pattern.
