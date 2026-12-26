Here's a Python function that does a practical syntax check. I chose Python, the standard library only, and ordinary `name@domain.tld` addresses.

```python
import re

_LOCAL = re.compile(r"[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*")
_LABEL = re.compile(r"[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?")


def is_valid_email(address: str) -> bool:
    """Return True if address looks like a syntactically valid email."""
    if not isinstance(address, str) or len(address) > 254:
        return False

    local, sep, domain = address.rpartition("@")
    if not sep or len(local) > 64 or not _LOCAL.fullmatch(local):
        return False

    labels = domain.split(".")
    return (
        len(labels) >= 2
        and all(_LABEL.fullmatch(label) for label in labels)
        and not labels[-1].isdigit()
    )
```

Examples:

```python
is_valid_email("jane.doe+news@example.co.uk")  # True
is_valid_email("jane..doe@example.com")        # False, consecutive dots
is_valid_email("jane@localhost")               # False, no TLD
is_valid_email("jane@-example.com")            # False, leading hyphen
is_valid_email(" jane@example.com")            # False, strip input first
```

It deliberately rejects some rare or special forms: quoted local parts (`"a b"@example.com`), IP literals (`user@[192.168.0.1]`) and non-ASCII characters. Internationalized domains pass only in their `xn--` form.

A syntax check can't tell you whether the mailbox exists. If that matters, send a confirmation link. I haven't run this code, since I have no way to execute it in this session.
