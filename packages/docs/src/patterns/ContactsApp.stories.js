import { html } from 'lit';
import { monogram } from '@neocloud/kit/patterns/icon-tile.js';
import { screen, screenStory, screenGlobals, appearanceOf } from '../frames.js';

/**
 * A contacts app, as iOS 18's Contacts is built and as NeoCloud builds it: Lists › a list of people › a person's card,
 * with New Contact and Edit as forms.
 *
 * | Screen | iOS 18 Contacts | NeoCloud |
 * | --- | --- | --- |
 * | **Lists** | the account's lists on grey: All iPhone, then each list, with a count and a chevron | `nc-list` of `nc-row symbol value accessory="chevron"` |
 * | **A list of people** | My Card first, then the names under letters, edge to edge on white, with an A–Z index down the trailing edge | `nc-list appearance="plain"`: one `nc-section header="A"` per letter, `nc-row`s of names, the list in an `nc-section-index` |
 * | **A card** | the picture or initials, the name, Message, Call, Video and Mail buttons, then each field as its label over its value | `nc-stack-view` of an image, `nc-label`s and `nc-button`s; fields as rows of two `nc-label`s |
 * | **New Contact, Edit** | Cancel and Done, Add Photo, the name fields, then ⊖ on each phone and ⊕ add phone | a sheet (or a screen) of `nc-text-field` rows in an `editing` list, `accessory="delete"` and `"insert"` |
 *
 * **In SwiftUI** you'd write a `List` of `Section(letter)`s with `.listStyle(.plain)` and `.searchable`; a card as a
 * `VStack` header over a `List`; New Contact as a `.sheet` holding a `Form` of `TextField`s with `.onDelete` on the
 * phone numbers. SwiftUI has no section index before iOS 26 (`.listSectionIndexVisibility`); here it's
 * `<nc-section-index>` around the list.
 *
 * Long-press a person for their context menu (Call, Message, Share, Delete Contact; see Patterns/Swipe actions and
 * context menus for the code).
 *
 * **Not yet in the shell or kit** (written here from kit atoms): a profile header (picture, name, quick actions), a
 * label-over-value row, and the surname in bold within a name. The symbols for Video and a person's
 * location aren't bundled.
 */
export default {
  title: 'Patterns/Contacts app',
  tags: ['autodocs'],
  parameters: screenStory,
  globals: screenGlobals,
};

const people = ['Blaster', 'Bumblebee', 'Grimlock', 'Jazz', 'Laserbeak', 'Ratchet', 'Ravage', 'Shockwave', 'Soundwave', 'Starscream', 'Wheeljack'];
const byLetter = Object.entries(Object.groupBy(people, (name) => name[0]));

const listsScreen = html`
  <nc-screen title="Lists" data-screen="lists">
    <nc-bar-item system-item="add" aria-label="Add List"></nc-bar-item>
    <nc-list>
      <nc-section header="iPhone">
        <nc-row text="All iPhone" symbol="person.3" value=${String(people.length)} accessory="chevron"></nc-row>
        <nc-row text="Platform Team" symbol="person.2" value="4" accessory="chevron"></nc-row>
        <nc-row text="Suppliers" symbol="person.2" value="0" accessory="chevron"></nc-row>
      </nc-section>
    </nc-list>
  </nc-screen>`;

/** The lists: a list of places, each with how many people are in it. */
export const Lists = {
  render: (args, context) => screen(html`<nc-stack>${listsScreen}</nc-stack>`, { appearance: appearanceOf(context) }),
};

/** People: My Card, then the names under their letters, edge to edge on white; New Contact in the bar. */
export const People = {
  render: (args, context) => screen(html`<nc-stack>
    ${listsScreen}
    <nc-screen title="All iPhone" ground="plain" data-screen="people">
      <nc-bar-item system-item="add" aria-label="New Contact"></nc-bar-item>
      <nc-search placeholder="Search"></nc-search>
      <nc-section-index>
        <nc-list appearance="plain">
          <nc-section>
            <nc-row text="Optimus Prime" subtitle="My Card" image=${monogram('Optimus Prime', 60)}></nc-row>
          </nc-section>
          ${byLetter.map(([letter, names]) => html`<nc-section header=${letter}>
            ${names.map((name) => html`<nc-row text=${name}></nc-row>`)}
          </nc-section>`)}
        </nc-list>
      </nc-section-index>
    </nc-screen>
  </nc-stack>`, { appearance: appearanceOf(context) }),
};

/** A field as Contacts shows it: its label over its value, the value in the tint when it does something (calls, mails). */
const field = (label, value, tinted = true) => html`<nc-row>
  <div style="display:grid;gap:2px;padding:8px 0">
    <nc-label font="subheadline" text=${label}></nc-label>
    <nc-label text=${value} text-color=${tinted ? 'tintColor' : 'label'} number-of-lines="0"></nc-label>
  </div>
</nc-row>`;

/** A person's card: the initials and name, the quick actions, then each field. Edit is in the bar. */
export const Card = {
  render: (args, context) => screen(html`<nc-stack>
    <nc-screen title="All iPhone" ground="plain" data-screen="people"></nc-screen>
    <nc-screen title="" data-screen="card">
      <nc-bar-item title="Edit"></nc-bar-item>
      <nc-stack-view axis="vertical" alignment="center" spacing="6" style="padding:8px 16px 20px">
        <img src=${monogram('Shockwave', 96)} width="96" height="96" alt="" style="border-radius:50%">
        <nc-label font="caption1" text-color="secondaryLabel" text="SITE RELIABILITY · NEOCLOUD"></nc-label>
        <nc-label font="largeTitle" text="Shockwave"></nc-label>
        <nc-stack-view axis="horizontal" distribution="fillEqually" spacing="8" style="width:100%;margin-top:8px">
          <nc-button configuration="gray" image="message.fill" image-placement="top" title="message"></nc-button>
          <nc-button configuration="gray" image="phone.fill" image-placement="top" title="call"></nc-button>
          <nc-button configuration="gray" image="envelope.fill" image-placement="top" title="mail"></nc-button>
        </nc-stack-view>
      </nc-stack-view>
      <nc-list>
        <nc-section>
          ${field('mobile', '+44 7700 900123')}
          ${field('work', '+44 20 7946 0958')}
        </nc-section>
        <nc-section>${field('work', 'shockwave@neocloud.dev')}</nc-section>
        <nc-section>${field('work', '1 Data Centre Way\nSlough SL1 4XX\nUnited Kingdom', false)}</nc-section>
        <nc-section>
          <nc-row text="Send Message" action></nc-row>
          <nc-row text="Share Contact" action></nc-row>
        </nc-section>
      </nc-list>
    </nc-screen>
  </nc-stack>`, { appearance: appearanceOf(context) }),
};

/** A labelled phone field in an editing list: ⊖ to remove it, its label, the number. */
const phone = (label, number) => html`<nc-row accessory="delete">
  <nc-text-field style="width:100%" left-view-mode="always" keyboard-type="phonePad" .text=${number}>
    <nc-label slot="left-view" text=${label} text-color="tintColor" style="margin-inline-end:16px"></nc-label>
  </nc-text-field>
</nc-row>`;

/**
 * New Contact, as a large sheet over the list: Cancel and Done (disabled until there is a name), Add Photo, the name
 * fields, then the phone numbers with ⊖ and the ⊕ row that adds one. The list is `editing` so the ⊖ and ⊕ show.
 */
export const NewContact = {
  render: (args, context) => screen(html`<nc-stack>
      <nc-screen title="All iPhone" ground="plain">
        <nc-bar-item system-item="add" aria-label="New Contact"></nc-bar-item>
        <nc-list appearance="plain">${byLetter.slice(0, 3).map(([letter, names]) => html`<nc-section header=${letter}>${names.map((name) => html`<nc-row text=${name}></nc-row>`)}</nc-section>`)}</nc-list>
      </nc-screen>
    </nc-stack>
    <nc-sheet detents="large" presented is-modal-in-presentation>
      <nc-stack>
        <nc-screen title="New Contact">
          <nc-bar-item system-item="cancel" placement="leading"></nc-bar-item>
          <nc-bar-item system-item="done" prominent></nc-bar-item>
          <nc-stack-view axis="vertical" alignment="center" spacing="10" style="padding:8px 16px 4px">
            <img src=${monogram('Jet Fire', 120)} width="120" height="120" alt="" style="border-radius:50%">
            <nc-button configuration="gray" corner-style="capsule" button-size="small" title="Add Photo"></nc-button>
          </nc-stack-view>
          <nc-list editing>
            <nc-section>
              <nc-row><nc-text-field style="width:100%" .text=${'Jet'} placeholder="First name"></nc-text-field></nc-row>
              <nc-row><nc-text-field style="width:100%" .text=${'Fire'} placeholder="Last name"></nc-text-field></nc-row>
              <nc-row><nc-text-field style="width:100%" placeholder="Company"></nc-text-field></nc-row>
            </nc-section>
            <nc-section>
              ${phone('mobile', '+44 7700 900456')}
              <nc-row text="add phone" accessory="insert"></nc-row>
            </nc-section>
            <nc-section>
              <nc-row text="add email" accessory="insert"></nc-row>
            </nc-section>
          </nc-list>
        </nc-screen>
      </nc-stack>
    </nc-sheet>`, { appearance: appearanceOf(context) }),
};
