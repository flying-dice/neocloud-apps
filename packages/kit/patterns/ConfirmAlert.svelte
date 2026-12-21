<script>
  /**
   * The question before something that can't be undone ("Discard changes?", "Remove Agent?"): a title, what it means,
   * the safe choice (cancel style) and the destructive one in red. Mount it to ask; `onconfirm` or `oncancel` answers.
   */
  let { title, message, cancelTitle = 'Cancel', confirmTitle, onconfirm, oncancel, ...rest } = $props();
  let answered = false;
  const answer = confirmed => {
    if (answered) return;
    answered = true;
    (confirmed ? onconfirm : oncancel)?.();
  };
  // The alert dismisses before it runs the action chosen, as UIKit's does, so a dismissal counts as "no" only once an
  // action has had its turn (#27).
  const dismissed = () => setTimeout(() => answer(false));
</script>

<nc-alert-controller presented preferred-style="alert" {title} {message} {...rest}
  onactionTriggered={event => answer(event.detail?.index === 1)} ondidDismiss={dismissed}>
  <nc-alert-action title={cancelTitle} action-style="cancel"></nc-alert-action>
  <nc-alert-action title={confirmTitle} action-style="destructive" preferred></nc-alert-action>
</nc-alert-controller>
