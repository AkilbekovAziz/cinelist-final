from rest_framework.permissions import SAFE_METHODS, BasePermission


class IsOwnerOrReadOnly(BasePermission):
    """Anyone may read. Only the owner of an object may change or delete it.

    The view says which field holds the owner via `owner_field`
    (for example "author" on Review, "created_by" on Movie).
    """

    message = "You can only change objects that you created."

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:  # GET, HEAD, OPTIONS
            return True
        owner = getattr(obj, getattr(view, "owner_field", "owner"), None)
        # Objects without an owner (seed data added by nobody) can be edited by any logged-in user.
        return owner is None or owner == request.user
