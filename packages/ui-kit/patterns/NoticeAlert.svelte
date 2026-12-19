<script>
  /**
   * An alert that only tells something ("Build Bot answered."): a title, a sentence and one OK. Mount it to show;
   * `ondismiss` runs once it is answered.
   */
  let { title, message, okTitle = 'OK', ondismiss, ...rest } = $props();
  let answered = false;
  const done = () => { if (!answered) { answered = true; ondismiss?.(); } };
</script>

<ui-alert-controller presented preferred-style="alert" {title} {message} {...rest}
  onactionTriggered={done} ondidDismiss={done}>
  <ui-alert-action title={okTitle} action-style="default" preferred></ui-alert-action>
</ui-alert-controller>
