Here’s a practical Python function for checking common email address formats:

```python
import re

def is_valid_email(address: str) -> bool:
    if not isinstance(address, str) or len(address) > 254:
        return False

    local, separator, domain = address.rpartition("@")
    if not separator or not local or len(local) > 64:
        return False

    if not re.fullmatch(r"[A-Za-z0-9!#$%&'*+/=?^_`{|}~.-]+", local):
        return False
    if local.startswith(".") or local.endswith(".") or ".." in local:
        return False

    labels = domain.split(".")
    if len(labels) < 2:
        return False

    return all(
        len(label) <= 63
        and re.fullmatch(r"[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?", label)
        for label in labels
    )
```

This accepts common ASCII email addresses. It checks formatting, not whether the mailbox exists, and intentionally excludes less common formats such as quoted local parts and internationalized addresses.
