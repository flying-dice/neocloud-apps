<script>
  import { monogram } from './icon-tile.js';
  import { attrs } from './attrs.js';

  /**
   * The account row at the top of Settings: a large avatar, a bold name and a two-line description, in its own inset
   * section, pushing to the account. `image` is a picture URL; without one the initials of `title` stand in.
   */
  let { title, subtitle, image, onselect, ...rest } = $props();
</script>

<ui-collection-view list-appearance="insetGrouped" scrolls="false" {...rest}>
  <ui-list-section>
    <ui-collection-view-list-cell configuration="subtitleCell" text={title} secondary-text={subtitle}
      image={image ?? monogram(title, 60)} image-maximum-size="60" image-reserved-width="60" image-corner-radius="30"
      text-font="title2Emphasized" {@attach attrs({ accessories: 'disclosureIndicator' })} ondidSelectItem={() => onselect?.()}>
    </ui-collection-view-list-cell>
  </ui-list-section>
</ui-collection-view>
