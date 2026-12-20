---
type: story
importance: "Must have"
---

# Delete a name

As the person who runs my home network, I want to delete a name, so that the server stops answering for a machine that has gone.

## Acceptance criteria

- Deleting removes one name and address only; a name's other addresses stay.
- The person is asked first, and the question names the name and the address ("Delete plex.home at 192.168.1.20?") and says what deleting does. Saying no leaves everything as it was.
- After deleting, the deleted name is no longer open, and the names that are left are in front of the person.
- The person can learn, where the name is shown, that an address is changed by deleting the name and adding it again.

## Related

- Design: [DNS](../designs/001-dns.md)
- Decision: [No passing confirmations](../decisions/001-no-passing-confirmations.md)
