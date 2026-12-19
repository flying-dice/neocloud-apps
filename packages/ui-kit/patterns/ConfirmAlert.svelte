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
</script>

<ui-alert-controller presented preferred-style="alert" {title} {message} {...rest}
  onactionTriggered={event => answer(event.detail?.index === 1)} ondidDismiss={() => answer(false)}>
  <ui-alert-action title={cancelTitle} action-style="cancel"></ui-alert-action>
  <ui-alert-action title={confirmTitle} action-style="destructive" preferred></ui-alert-action>
</ui-alert-controller>
