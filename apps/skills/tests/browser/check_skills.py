"""Browser acceptance against the actual packaged Skills frontend."""

import argparse
from pathlib import Path
import re

from playwright.sync_api import expect, sync_playwright

from fixture import BODY, ROOT, CardSkills, Skills, serve


def button(page, name):
    return page.get_by_role('button', name=name, exact=True)


def tab(page, name):
    return page.get_by_role('tab', name=name, exact=True)


def row(page, text):
    # A Library row: a Framework7 ListItem link named by its label and count ("quality, 2 skills").
    return page.locator('#library').get_by_role('link', name=text).filter(visible=True)


def skill(page, name):
    return page.locator('#skill-list a.item-link').filter(has_text=name)


def action(page, name):
    button(page, 'Skill actions').filter(visible=True).click()
    page.get_by_role('menuitem', name=name, exact=True).click()


def submit(page, name):
    # The open form (a Framework7 Popup) or question (a Framework7 Dialog).
    page.locator('#prompt.modal-in, [data-testid=skills-question]').get_by_role('button', name=name, exact=True).click()


def no_overflow(page):
    assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
    assert page.evaluate('visualViewport.scale === 1')


def label_fits(label, width):
    scroll, client = label.evaluate('label => [label.scrollWidth, label.clientWidth]')
    assert scroll <= client, (width, scroll, client)


def browse(page, url):
    page.goto(url)
    expect(skill(page, 'launch-checks')).to_be_visible()
    expect(skill(page, 'tidy-notes')).to_be_visible()
    assert page.locator('#skill-list a.item-link').count() == 2
    button(page, 'Find a skill').click()
    query = page.get_by_role('searchbox', name='Find a skill')
    query.fill('REPEATABLE')
    expect(skill(page, 'launch-checks')).to_be_visible()
    expect(skill(page, 'tidy-notes')).to_have_count(0)
    query.fill('missing phrase')
    expect(page.locator('#skill-list')).to_contain_text('missing phrase')
    query.fill('')
    row(page, re.compile('^quality')).click()
    expect(page.get_by_role('heading', name='quality')).to_be_visible()
    expect(skill(page, 'tidy-notes')).to_have_count(0)
    target = skill(page, 'launch-checks')
    target.focus()
    page.keyboard.press('Enter')
    expect(page.get_by_role('heading', name='Launch checklist')).to_be_visible()
    expect(page.locator('#skill-detail article')).to_contain_text('Literal HTML')
    expect(page.locator('#skill-detail [data-test-raw]')).to_have_count(0)
    expect(page.get_by_text('Operations', exact=False)).to_be_visible()
    expect(page.get_by_text('Repeatable launch checks', exact=True).last).to_be_visible()
    expect(page.locator('#skill-detail textarea')).to_have_count(0)
    action(page, 'Copy Text')
    expect(page.get_by_role('status').filter(has_text=re.compile('copied', re.I))).to_be_visible()
    assert page.evaluate('window.copiedSkillText') == ROOT + BODY
    tab(page, 'Source').click()
    expect(page.locator('#skill-detail article')).to_contain_text('version: 2.1')
    expect(page.locator('#skill-detail article')).to_contain_text('description: Repeatable launch checks')
    page.get_by_role('link', name='Open guides/review.md', exact=True).click()
    expect(page.get_by_role('heading', name='Team review')).to_be_visible()
    tab(page, 'Source').click()
    expect(page.locator('#skill-detail article')).to_contain_text('# Team review')
    no_overflow(page)


def touch_reading(page, url, output, label):
    page.goto(url)
    row(page, re.compile('^All Skills')).tap()
    expect(skill(page, 'launch-checks')).to_be_visible()
    skill(page, 'launch-checks').tap()
    expect(page.get_by_role('heading', name='Launch checklist')).to_be_visible()
    pre = page.locator('#skill-detail pre')
    assert pre.evaluate('(el) => el.scrollWidth > el.clientWidth')
    no_overflow(page)
    if output:
        page.screenshot(path=output / f'{label}.png')
    tab(page, 'Source').tap()
    expect(page.locator('#skill-detail article')).to_contain_text('version: 2.1')
    no_overflow(page)
    page.get_by_role('link', name='Open logs/check.txt', exact=True).tap()
    expect(page.locator('#skill-detail article')).to_contain_text('second line')
    expect(tab(page, 'Preview')).to_have_count(0)
    page.get_by_role('button', name=re.compile('^Back(?:$| to launch-checks)')).filter(visible=True).tap()
    expect(page.get_by_role('heading', name='Launch checklist')).to_be_visible()
    button(page, 'Back').tap()
    expect(skill(page, 'launch-checks')).to_have_attribute('aria-current', 'true')
    expect(page.locator('#skill-detail')).not_to_be_visible()
    button(page, 'Library').tap()
    expect(row(page, re.compile('^All Skills'))).to_be_visible()


def tablet_library(page, url):
    page.goto(url + '/')
    expect(skill(page, 'launch-checks')).to_be_visible()
    skill(page, 'launch-checks').tap()
    expect(skill(page, 'tidy-notes')).to_be_visible()
    expect(page.get_by_role('heading', name='Launch checklist')).to_be_visible()
    button(page, 'Library').tap()
    row(page, re.compile('^release')).tap()
    expect(page.get_by_role('heading', name='release')).to_be_visible()
    expect(skill(page, 'tidy-notes')).to_have_count(0)
    expect(page.get_by_role('heading', name='Launch checklist')).to_be_visible()
    no_overflow(page)


def library_tag_legibility(page, url, api):
    short_tag = 'engineering'
    long_tag = 'engineering-release-validation-notes-and-other-very-long-tags'

    def tagged_metadata(skill):
        metadata = Skills.metadata(skill)
        if skill['id'] == 1:
            metadata['tags'].extend((short_tag, long_tag))
        return metadata

    api.metadata = tagged_metadata
    page.goto(url)
    page.evaluate('document.fonts.ready')
    short_row = page.get_by_test_id(f'skills-library-row-tag-{short_tag}')
    short_label = page.get_by_test_id(f'skills-library-label-tag-{short_tag}')
    long_label = page.get_by_test_id(f'skills-library-label-tag-{long_tag}')
    all_skills = page.get_by_test_id('skills-library-row-all')
    for width in (980, 900):
        page.set_viewport_size(dict(width=width, height=640))
        assert short_row.bounding_box()['height'] >= 44, short_row.bounding_box()
        label_fits(short_label, width)
        short_row.click()
        expect(short_row).to_have_attribute('aria-current', 'true')
        label_fits(short_label, width)
        assert long_label.evaluate("""label => {
            const style = getComputedStyle(label);
            return style.whiteSpace === 'nowrap' && style.textOverflow === 'ellipsis'
                && label.scrollWidth > label.clientWidth;
        }""")
        no_overflow(page)
        all_skills.click()


def recovery(page, url, api):
    api.failures['GET', '/api/skills'] = (503, 'The skill library is offline.')
    page.goto(url)
    expect(page.get_by_text('The skill library is offline.', exact=True).filter(visible=True).first).to_be_visible()
    button(page, 'Try Again').click()
    expect(skill(page, 'launch-checks')).to_be_visible()
    skill(page, 'launch-checks').click()
    action(page, 'Edit')
    draft = page.get_by_role('textbox', name='File text')
    original = ROOT + BODY
    expect(draft).to_have_value(original)
    expect(button(page, 'Save')).to_be_disabled()
    draft.fill('x' * 200_001)
    expect(button(page, 'Save')).to_be_disabled()
    expect(page.get_by_test_id('skills-editor-status')).to_contain_text('200,000')
    draft.fill(original + '\n## Verify the report\n')
    api.failures['PATCH', '/api/skills/1/files/11'] = (503, 'The host refused this save.')
    button(page, 'Save').click()
    expect(page.get_by_role('alert').filter(has_text='The host refused this save.')).to_be_visible()
    expect(draft).to_have_value(original + '\n## Verify the report\n')
    assert api.skills[1]['files'][0]['text'] == original
    draft.fill(original + '\n## Updated report\n')
    expect(page.get_by_text('The host refused this save.', exact=True)).to_have_count(0)
    page.keyboard.press('Escape')
    submit(page, 'Keep Editing')
    expect(draft).to_be_focused()
    expect(draft).to_have_value(original + '\n## Updated report\n')
    tab(page.locator('#editor'), 'Preview').click()
    expect(page.get_by_role('heading', name='Updated report')).to_be_visible()
    button(page, 'Save').click()
    expect(page.get_by_role('heading', name='Updated report')).to_be_visible()
    expect(draft).to_have_count(0)
    # Saved appears only after openSkill and the follow-up refresh both finish.
    expect(page.get_by_test_id('skills-toast')).to_have_text('Saved')
    expect(page.locator('.toast.modal-in')).to_contain_text('Saved')
    assert api.skills[1]['files'][0]['revision'] == 2
    assert api.skills[1]['files'][1]['text'].startswith('# Team review')
    action(page, 'Edit')
    draft.fill('A draft to discard')
    page.get_by_test_id('skills-editor-cancel').click()
    submit(page, 'Discard Changes')
    expect(draft).to_have_count(0)
    expect(page.get_by_role('heading', name='Updated report')).to_be_visible()
    page.reload()
    skill(page, 'launch-checks').click()
    expect(page.get_by_role('heading', name='Updated report')).to_be_visible()


def author(page, url, api):
    page.goto(url)
    expect(skill(page, 'launch-checks')).to_be_visible()
    button(page, 'Add Skill').click()
    name = page.get_by_label('Name', exact=True)
    expect(name).to_be_visible()
    expect(page.get_by_test_id('skills-prompt-submit')).to_be_disabled()
    name.fill('launch-checks')
    submit(page, 'Add')
    expect(page.get_by_role('alert').filter(has_text='launch-checks')).to_be_visible()
    name.fill('ops-guide')
    page.get_by_label('Description', exact=True).fill('Notes: "Ready"')
    submit(page, 'Add')
    expect(skill(page, 'ops-guide')).to_be_visible()
    expect(page.locator('#skill-detail')).to_contain_text('Notes: "Ready"')
    action(page, 'Rename Skill')
    expect(name).to_have_value('ops-guide')
    name.fill('ops-reference')
    submit(page, 'Rename')
    expect(skill(page, 'ops-reference')).to_be_visible()
    action(page, 'Add File')
    path = page.get_by_label('Path', exact=True)
    path.fill('../outside')
    expect(page.get_by_role('alert').filter(has_text=re.compile('path', re.I))).to_be_visible()
    expect(page.get_by_test_id('skills-prompt-submit')).to_be_disabled()
    path.fill('docs/workflow.md')
    submit(page, 'Add')
    draft = page.get_by_role('textbox', name='File text')
    expect(draft).to_be_visible()
    draft.fill('# Release workflow')
    button(page, 'Save').click()
    expect(page.get_by_role('heading', name='Release workflow')).to_be_visible()
    action(page, 'Rename File')
    expect(path).to_have_value('docs/workflow.md')
    path.fill('docs/steps.md')
    submit(page, 'Rename')
    expect(page.locator('#skill-detail').get_by_role('heading', name='docs/steps.md')).to_be_visible()
    action(page, 'Delete File')
    expect(page.get_by_text(re.compile('Delete.*docs/steps.md'))).to_be_visible()
    submit(page, 'Delete')
    expect(page.get_by_role('link', name='Open docs/steps.md', exact=True)).to_have_count(0)
    action(page, 'Delete Skill')
    expect(page.get_by_text(re.compile('Agents given this skill earlier keep their copy'))).to_be_visible()
    submit(page, 'Cancel')
    expect(skill(page, 'ops-reference')).to_be_visible()
    action(page, 'Delete Skill')
    submit(page, 'Delete')
    expect(skill(page, 'ops-reference')).to_have_count(0)
    assert len(api.skills) == 2


def workspace_geometry(page, url, output, label):
    page.goto(url)
    library = page.get_by_test_id('skills-library')
    skills = page.get_by_test_id('skills-list-pane')
    reader = page.get_by_test_id('skills-reader')
    width = page.viewport_size['width']
    if width >= 900:
        # The card's dividers at 198 and 458 of 1032, scaled with the window (product owner, 13 December 2026).
        expect(library).to_be_visible()
        expect(skill(page, 'launch-checks')).to_be_visible()
        assert abs(skills.bounding_box()['x'] - width * 198 / 1032) <= 1, skills.bounding_box()
        assert abs(reader.bounding_box()['x'] - width * 458 / 1032) <= 1, reader.bounding_box()
    elif width >= 700:
        expect(library).to_be_hidden()
        expect(skill(page, 'launch-checks')).to_be_visible()
        assert abs(reader.bounding_box()['x'] - 260) <= 1
        toggle = page.get_by_test_id('skills-library-toggle')
        toggle.click()
        expect(library).to_be_visible()
        expect(library).not_to_have_attribute('inert', re.compile('.*'))
        phone = page.viewport_size['height'] < 500
        expected_width = width if phone else 238
        assert abs(library.bounding_box()['width'] - expected_width) <= 1
        # Inert views can still paint above a drawer. Check the stacking context too.
        expect(skills).to_have_css('isolation', 'isolate')
        expect(reader).to_have_css('isolation', 'isolate')
        if phone:
            expect(page.get_by_test_id('skills-library-close')).to_have_count(0)
            page.get_by_test_id('skills-library-row-all').click()
            expect(page.locator('#list-title')).to_be_focused()
            expect(library).to_be_hidden()
            toggle.click()
        # The list and reader under the open Library take no focus.
        expect(skills).to_have_attribute('inert', re.compile('.*'))
        page.keyboard.press('Escape')
        expect(toggle).to_be_focused()
        expect(library).to_be_hidden()
        skill(page, 'launch-checks').click()
    else:
        expect(library).to_be_visible()
        expect(skills).to_be_hidden()
        row(page, re.compile('^All Skills')).click()
        expect(skills).to_be_visible()
        expect(library).to_be_hidden()
        skill(page, 'launch-checks').click()
        expect(reader).to_be_visible()
        expect(skills).to_be_hidden()
        # The phone reader's round glass Back: its glyph centred in Framework7's bar button.
        back = page.get_by_test_id('skills-reader-back')
        side = box(back.locator('xpath=ancestor::div[contains(@class, "left")][1]'))
        glyph = box(back.locator('i.icon'))
        assert abs(glyph['y'] + glyph['height'] / 2 - side['y'] - side['height'] / 2) <= 1, (glyph, side)
        assert abs(glyph['x'] + glyph['width'] / 2 - side['x'] - side['width'] / 2) <= 1, (glyph, side)
    expect(page.get_by_role('heading', name='Launch checklist')).to_be_visible()
    if width >= 700:
        # The card's hairline between the list and the reader, though the list's rows have none.
        expect(skills).not_to_have_css('border-right-width', '0px')
        expect(skills).not_to_have_css('border-right-color', 'rgba(0, 0, 0, 0)')
        # A wide pane's bar keeps its buttons at the pane's trailing edge, inside the bar's 16 padding, in landscape
        # phone windows too.
        actions, pane = box(page.get_by_test_id('skills-actions')), box(reader)
        assert abs(pane['right'] - actions['right'] - 16) <= 1, (actions, pane)
        if page.viewport_size['height'] < 500:
            # In the standalone launcher only the trailing pane makes room for the window button.
            page.evaluate("document.documentElement.dataset.ncFrame = 'phone'")
            title = page.locator('#list-title').bounding_box()
            assert title and title['width'] >= 70, title
            assert pane['right'] - box(page.get_by_test_id('skills-actions'))['right'] >= 60
            page.evaluate("delete document.documentElement.dataset.ncFrame")
    no_overflow(page)
    if output:
        page.evaluate('document.fonts.ready')
        page.screenshot(path=output / f'{label}.png', animations='disabled', caret='hide')


HIT_AREA = """element => {
    const rect = element.getBoundingClientRect();
    const owns = hit => { for (let node = hit; node; node = node.parentNode || node.host) if (node === element) return true; return false; };
    const reach = (dx, dy) => {
        let n = 0;
        while (n < 40 && owns(document.elementFromPoint(rect.x + rect.width / 2 + dx * (n + 1), rect.y + rect.height / 2 + dy * (n + 1)))) n++;
        return n;
    };
    return { height: rect.height, hitHeight: reach(0, -1) + reach(0, 1) + 1, hitWidth: Math.min(rect.width, reach(-1, 0) + reach(1, 0) + 1) };
}"""


def box(locator):
    return locator.evaluate('element => element.getBoundingClientRect().toJSON()')


def card_geometry(page, url, output, label):
    """The approved card's three skills at the card's own iPad and iPhone sizes, measured against the card."""
    page.goto(url)
    page.evaluate('document.fonts.ready')
    phone = page.viewport_size['width'] < 700
    if phone:
        # Return from the landscape navigation bar to a short, scrollable Library.
        size = page.viewport_size
        page.set_viewport_size(dict(width=874, height=402))
        expect(page.locator('#library-pane .navbar:not(.navbar-large)')).to_have_count(1)
        expect(page.get_by_test_id('skills-library-close')).to_have_count(0)
        page.set_viewport_size(dict(width=402, height=240))
        bar = page.locator('#library-pane .navbar')
        expect(bar.locator('.title-large')).to_be_visible()
        page.locator('#library').evaluate('el => el.scrollTop = el.scrollHeight')
        expect(bar).to_have_class(re.compile('navbar-large-collapsed'))
        page.locator('#library').evaluate('el => el.scrollTop = 0')
        expect(bar).not_to_have_class(re.compile('navbar-large-collapsed'))
        page.set_viewport_size(size)
        library = box(page.locator('#library-pane .title-large #library-title'))
        first = box(row(page, re.compile('^All Skills')))
        assert abs(library['x'] - 16) <= 1 and library['bottom'] <= first['y'], (library, first)
        row(page, re.compile('^All Skills')).click()
        expect(page.locator('#list-pane .title-large #list-title')).to_be_visible()
    target = skill(page, 'release-check')
    expect(target).to_be_visible()
    tiles = page.locator('#skill-list .skills-tile-row')
    expect(tiles).to_have_count(3)
    for tile in tiles.all():
        assert box(tile)['width'] == 24
        expect(tile.locator('.f7-icons')).to_have_text('doc_text')
    target.click()
    expect(page.get_by_role('heading', name='Release check')).to_be_visible()
    if not phone:
        # Opening a skill beside the list keeps focus on its row (the reader shows it; nothing hid the row).
        page.wait_for_timeout(300)
        expect(target).to_be_focused()
        rows = page.locator('#skill-list li.media-item')
        expect(rows).to_have_count(3)
        count = box(page.locator('.skills-count'))
        title = box(page.locator('#list-title'))
        bar = box(page.locator('#list-pane .navbar'))
        tops = [box(rows.nth(index))['y'] for index in range(3)]
        # The card at 1032: the title at the pane's leading edge, the count centred at 57.5 under it, the hairline at
        # 81, and rows from 91 on a 95 pt pitch with inline versions.
        assert abs(title['x'] - box(page.locator('#list-pane'))['x'] - 16) <= 1, title
        assert abs(count['y'] + count['height'] / 2 - 57.5) <= 1, count
        assert abs(bar['bottom'] - 81) <= 1, bar
        assert abs(tops[0] - 91) <= 1 and all(abs(b - a - 95) <= 1 for a, b in zip(tops, tops[1:])), tops
        # Plain 24 pt document symbols; Footnote 13/18 descriptions, at most two lines.
        for text in page.locator('#skill-list .item-text').all():
            assert text.evaluate("""element => getComputedStyle(element).fontSize === '13px'
                && getComputedStyle(element).lineHeight === '18px' && element.clientHeight <= 36""")
        # The reader: its hairline at 57, its title at its leading edge, and the 48 pt hero 21 under the bar.
        reader_bar = box(page.locator('#reader-pane .navbar'))
        assert abs(reader_bar['bottom'] - 57) <= 1, reader_bar
        assert abs(box(page.locator('#detail-heading'))['x'] - box(page.locator('#reader-pane'))['x'] - 16) <= 1
        assert abs(box(page.locator('.skills-hero'))['y'] - 78) <= 1
        assert box(page.locator('.skills-tile-hero'))['width'] == 48
    else:
        # The iPhone card: the title centred between the round buttons, Before publishing on the paragraphs' 10.
        title = box(page.locator('#detail-heading'))
        assert abs(title['x'] + title['width'] / 2 - page.viewport_size['width'] / 2) <= 1, title
    paragraph = box(page.locator('#skill-detail .skills-prose > p').first)
    heading = box(page.get_by_role('heading', name='Before publishing'))
    assert abs(heading['y'] - paragraph['bottom'] - 10) <= 0.5, (paragraph, heading)
    # The card's 24 pt tags and 32 pt Preview/Source stay drawn at that size, each a 44 pt target.
    controls = [(tag, tag) for tag in page.locator('#skill-detail .skills-tag').all()]
    controls.append((page.locator('#skill-detail .skills-mode'), page.locator('#skill-detail .skills-mode-area')))
    for drawn, target in controls:
        drawn.scroll_into_view_if_needed()
        area = target.evaluate(HIT_AREA)
        assert box(drawn)['height'] in (24, 32) and area['hitHeight'] >= 44 and area['hitWidth'] >= 44, (box(drawn), area)
    page.locator('#skill-detail .skills-mode').evaluate('element => element.scrollIntoView({ block: "center" })')
    mode = box(page.locator('#skill-detail .skills-mode'))
    page.mouse.click(mode['x'] + mode['width'] * 0.75, mode['y'] - 5)
    expect(page.locator('#skill-detail article')).to_contain_text('version: 1.2.0')
    no_overflow(page)
    if output:
        page.evaluate('document.activeElement?.blur()')
        page.screenshot(path=output / f'{label}.png', animations='disabled', caret='hide')


VISIBLE_FOCUS = """() => {
    const element = document.activeElement;
    if (!element || element === document.body) return false;
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && !element.closest('[hidden], [inert]')
        && getComputedStyle(element).visibility !== 'hidden';
}"""


FOCUSED = "(() => { const e = document.activeElement; return e && e !== document.body ? e.id || e.dataset.testid || e.outerHTML.slice(0, 80) : null; })()"


def settled_focus(page, timeout=3000):
    # The layout settles over a frame or two after a resize: the same visible control holds focus for 300 ms.
    held, last = 0, None
    for _ in range(timeout // 50):
        current = page.evaluate(FOCUSED) if page.evaluate(VISIBLE_FOCUS) else None
        held = held + 1 if current and current == last else 0
        last = current
        if held >= 6:
            return current
        page.wait_for_timeout(50)
    raise AssertionError(f'no visible control kept focus at {page.viewport_size}: {last}')


def focus_stays_visible(page, width, height):
    page.set_viewport_size(dict(width=width, height=height))
    return settled_focus(page)


def focus_on(page, control):
    # Focus a control once its layout has settled (a pane that slides in takes its controls with it).
    expect(control).to_be_visible()
    page.wait_for_timeout(400)
    control.focus()
    expect(control).to_be_focused()


def focus_across_resize(page, url, output, label):
    """Keyboard focus survives resizing across the desktop, tablet and phone layouts, both ways."""
    sizes = [(1280, 900), (1032, 1376), (834, 1194), (402, 874), (834, 1194), (1032, 1376), (1280, 900)]
    # A skill's row, focused beside the reader, through every width and back.
    page.set_viewport_size(dict(width=1280, height=900))
    page.goto(url)
    target = skill(page, 'launch-checks')
    target.click()
    expect(page.get_by_role('heading', name='Launch checklist')).to_be_visible()
    focus_on(page, target)
    for width, height in sizes[1:3]:
        focus_stays_visible(page, width, height)
        # While the row is still shown beside the reader it keeps focus, so keyboard navigation resumes there.
        expect(target).to_be_focused()
    for width, height in sizes[3:]:
        focus_stays_visible(page, width, height)
    # Tab once the desktop layout has settled: the phone reader's Edit has gone.
    expect(page.get_by_role('button', name='Edit', exact=True)).to_have_count(0)
    before = settled_focus(page)
    page.keyboard.press('Tab')
    assert settled_focus(page) != before, 'Tab did not move focus on after the resizes'
    # The tablet's Library button goes when the Library joins the window: focus moves to the Library's title, and a
    # visible control keeps it on the way back down.
    page.set_viewport_size(dict(width=834, height=1194))
    toggle = page.get_by_test_id('skills-library-toggle')
    focus_on(page, toggle)
    page.set_viewport_size(dict(width=1280, height=900))
    expect(toggle).to_be_hidden()
    expect(page.get_by_test_id('skills-library-title')).to_be_focused()
    focus_stays_visible(page, 834, 1194)
    focus_stays_visible(page, 402, 874)
    # The phone reader's Back goes when the list joins the reader: focus moves to the reader's title, and comes back to a
    # visible control on the phone.
    page.goto(url)
    row(page, re.compile('^All Skills')).click()
    skill(page, 'launch-checks').click()
    back = page.get_by_test_id('skills-reader-back')
    focus_on(page, back)
    page.set_viewport_size(dict(width=1032, height=1376))
    expect(back).to_be_hidden()
    expect(page.locator('#detail-heading')).to_be_focused()
    focus_stays_visible(page, 402, 874)
    focus_stays_visible(page, 1280, 900)
    no_overflow(page)


def loading(page, url, output, label):
    """While the skills are on their way the Library, list and reader draw Framework7's skeleton text; the real rows replace them."""
    held = {'list': [], 'skill': []}
    holding = {'list': True, 'skill': True}

    def hold(kind):
        return lambda route: held[kind].append(route) if holding[kind] else route.continue_()

    def release(kind):
        holding[kind] = False
        for route in held[kind]:
            route.continue_()

    page.route(re.compile(r'/api/skills$'), hold('list'))
    page.route(re.compile(r'/api/skills/\d+$'), hold('skill'))
    page.goto(url)
    for testid, rows in (('skills-library-loading', 4), ('skills-list-loading', 3)):
        skeleton = page.get_by_test_id(testid)
        expect(skeleton).to_be_visible()
        expect(skeleton).to_have_attribute('aria-busy', 'true')
        expect(skeleton.locator('li')).to_have_count(rows)
    # One status for the list and one for the reader, mounted outside the busy placeholders.
    expect(page.get_by_test_id('skills-loading-status')).to_have_text('Loading skills…')
    expect(page.get_by_test_id('skills-reader-loading')).to_have_text('Loading the skill…')
    if output:
        page.screenshot(path=output / f'{label}.png', animations='disabled', caret='hide')
    # The list lands; the reader keeps its skeleton until its skill does.
    release('list')
    expect(skill(page, 'launch-checks')).to_be_visible()
    for testid in ('skills-library-loading', 'skills-list-loading'):
        expect(page.get_by_test_id(testid)).to_have_count(0)
    expect(page.get_by_test_id('skills-loading-status')).to_have_text('')
    expect(page.get_by_test_id('skills-reader-skeleton')).to_be_visible()
    expect(page.get_by_test_id('skills-reader-loading')).to_have_text('Loading the skill…')
    release('skill')
    expect(page.get_by_role('heading', name='Launch checklist')).to_be_visible()
    expect(page.get_by_test_id('skills-reader-skeleton')).to_have_count(0)
    expect(page.get_by_test_id('skills-reader-loading')).to_have_text('')


def framework7_ios(page, url, output, label):
    """The window is Framework7 Svelte with its iOS theme and the shared accent, its icon font drawn, and no Fleet UI Kit."""
    page.goto(url)
    if page.viewport_size['width'] < 700:
        row(page, re.compile('^All Skills')).click()
    expect(skill(page, 'launch-checks')).to_be_visible()
    page.evaluate('document.fonts.ready')
    state = page.evaluate("""() => {
        const glyph = document.querySelector('#skill-list .skills-tile i.f7-icons');
        const ligature = document.createElement('span');
        ligature.textContent = glyph.textContent.trim();
        ligature.style.cssText = 'position:absolute;font:inherit;font-size:' + getComputedStyle(glyph).fontSize;
        document.body.append(ligature);
        const text = ligature.getBoundingClientRect().width;
        ligature.remove();
        return {
            root: !!document.querySelector('.framework7-root'),
            ios: document.documentElement.classList.contains('ios'),
            kit: [...document.querySelectorAll('*')].filter(e => e.localName.startsWith('ui-')).length,
            fonts: [...document.fonts].some(f => f.family.replace(/["']/g, '') === 'Framework7 Icons' && f.status === 'loaded'),
            glyph: glyph.getBoundingClientRect().width, text,
            accent: getComputedStyle(document.querySelector('[data-testid=skills-add] i.f7-icons')).color,
            scheme: matchMedia('(prefers-color-scheme: dark)').matches,
        };
    }""")
    assert state['root'] and state['ios'] and not state['kit'], state
    # The font is declared and loaded, and the glyph is drawn: narrower than its ligature's name set as text.
    assert state['fonts'] and state['glyph'] < state['text'] / 2, state
    assert state['accent'] == ('rgb(64, 156, 255)' if state['scheme'] else 'rgb(0, 102, 204)'), state
    # The build ships its notices, each bundled package copy under its own version (dom7 4.0.6 nests ssr-window 4.0.2).
    notices = page.request.get(url + 'notices.txt').text()
    for heading in ('framework7 9.4.0 (MIT)', 'framework7-svelte 9.4.0 (MIT)', 'framework7-icons 5.0.5 (MIT)', 'svelte 5.59.2 (MIT)',
                    'markdown-it 15.0.3 (MIT)', 'ssr-window 4.0.2 (MIT)', 'ssr-window 5.0.1 (MIT)', 'dom7 4.0.6 (MIT)'):
        assert re.search('^' + re.escape(heading) + '$', notices, re.M), heading
    assert 'uikit' not in notices.lower()


# A control the keyboard can reach, as a person sees it: its name, or its test id, or its text.
FOCUS_NAME = """() => {
    const e = document.activeElement;
    if (!e || e === document.body) return null;
    return e.getAttribute('aria-label') || e.dataset.testid || e.id || e.textContent.trim().slice(0, 40);
}"""

# Every control that macOS WebKit could skip (a link or a button without tabindex) has an explicit tabindex, and nothing
# inside a disabled control or a visually disabled area is reachable.
TAB_ORDER_GAPS = """root => {
    const scope = root ? document.querySelector(root) : document;
    const shown = e => e.getClientRects().length && !e.closest('[inert]') && getComputedStyle(e).visibility !== 'hidden';
    const controls = [...scope.querySelectorAll('a, button, [role=button], [role=tab], [role=menuitem], input, textarea')].filter(shown);
    return {
        untabbable: controls.filter(e => (e.localName === 'a' || e.localName === 'button' || e.getAttribute('role') === 'button')
            && !e.hasAttribute('tabindex') && !e.closest('[aria-hidden=true]')).map(e => e.outerHTML.slice(0, 120)),
        disabledReachable: controls.filter(e => e.closest('.disabled, [aria-disabled=true]') && e.tabIndex >= 0)
            .map(e => e.outerHTML.slice(0, 120)),
    };
}"""


def tab_through(page, steps=60):
    # Each Tab lands on a visible control, or past the last one on the page itself (None) before it starts over.
    names = []
    for _ in range(steps):
        page.keyboard.press('Tab')
        name = page.evaluate(FOCUS_NAME)
        assert name is None or page.evaluate(VISIBLE_FOCUS), f'Tab reached a hidden control after {names}'
        names.append(name)
    return names


def in_order(names, expected):
    position = 0
    for name in names:
        if position < len(expected) and name == expected[position]:
            position += 1
    return position == len(expected)


def keyboard_order(page, url, output, label):
    """Tab reaches every control in reading order, each with an explicit tabindex for macOS WebKit."""
    page.goto(url)
    expect(page.get_by_role('heading', name='Launch checklist')).to_be_visible()
    gaps = page.evaluate(TAB_ORDER_GAPS, None)
    assert not gaps['untabbable'] and not gaps['disabledReachable'], gaps
    page.evaluate('document.activeElement?.blur()')
    names = tab_through(page)
    expected = ['All Skills, 2 skills', 'quality, 1 skill', 'release, 1 skill', 'Find a skill', 'Add Skill', 'skills-row-1',
                'skills-row-2', 'Skill actions', 'Show release', 'Show quality', 'Open guides/review.md', 'Open logs/check.txt']
    assert in_order(names, expected), names
    assert 'Preview' in names, names
    # Space on a tag chip, a button, filters by it; Enter on a Library row, a link, opens it.
    page.get_by_role('button', name='Show quality').focus()
    page.keyboard.press(' ')
    expect(page.get_by_role('heading', name='quality')).to_be_visible()
    row(page, re.compile('^All Skills')).focus()
    page.keyboard.press('Enter')
    expect(page.get_by_role('heading', name='All Skills')).to_be_visible()
    # Reopening the same skill must not undo an arrow-key change while the refresh is in flight.
    reader = page.get_by_test_id('skills-reader')
    request = re.compile(r'/api/skills/1$')
    held = []
    page.route(request, lambda route: held.append(route))
    try:
        with page.expect_request(request):
            skill(page, 'launch-checks').click()
        expect(reader).to_have_attribute('aria-busy', 'true')
        tab(page, 'Preview').focus()
        page.keyboard.press('ArrowRight')
        expect(tab(page, 'Source')).to_be_focused()
    finally:
        for route in held:
            route.continue_()
        page.unroute(request)
    expect(reader).to_have_attribute('aria-busy', 'false')
    expect(tab(page, 'Source')).to_be_focused()
    expect(tab(page, 'Source')).to_have_attribute('aria-selected', 'true')
    # Between 700 and 899 the closed Library is out of the Tab order; opened, the list and reader are.
    page.set_viewport_size(dict(width=834, height=1210))
    expect(page.get_by_test_id('skills-library')).to_be_hidden()
    page.evaluate('document.activeElement?.blur()')
    names = tab_through(page, 12)
    assert not any(name and name.startswith('All Skills') for name in names), names
    page.get_by_test_id('skills-library-toggle').click()
    expect(page.get_by_test_id('skills-library')).to_be_visible()
    names = tab_through(page, 6)
    assert 'Close Library' in names, names
    assert all(name is None or name.startswith(('All Skills', 'quality', 'release', 'Close Library')) for name in names), names


def disabled_states(page, url, output, label):
    """A control that cannot act now is drawn disabled, says so, and leaves the Tab order; nothing in it is reachable."""
    page.goto(url)
    expect(skill(page, 'launch-checks')).to_be_visible()
    button(page, 'Add Skill').click()
    submit_link = page.get_by_test_id('skills-prompt-submit')
    name = page.get_by_label('Name', exact=True)
    expect(name).to_be_focused()
    expect(submit_link).to_be_disabled()
    expect(submit_link).to_have_attribute('tabindex', '-1')
    assert not page.evaluate(TAB_ORDER_GAPS, '#prompt')['disabledReachable']
    # From the name, Tab goes to the description and on to Cancel, never to the disabled Add.
    names = tab_through(page, 3)
    assert 'Description' in names and 'skills-prompt-submit' not in names, names
    name.fill('Not a name!')
    expect(page.locator('#field-error')).to_contain_text('Start with a letter or digit')
    expect(name).to_have_attribute('aria-invalid', 'true')
    name.press('Enter')
    expect(page.locator('#prompt.modal-in')).to_be_visible()
    name.fill('ops-guide')
    expect(submit_link).to_be_enabled()
    expect(submit_link).to_have_attribute('tabindex', '0')
    page.get_by_test_id('skills-prompt-cancel').click()
    expect(page.locator('#prompt.modal-in')).to_have_count(0)
    # The editor's Save waits for a change, and is disabled again while a save is on its way.
    skill(page, 'launch-checks').click()
    action(page, 'Edit')
    save = page.get_by_test_id('skills-editor-save')
    expect(page.get_by_role('textbox', name='File text')).to_be_focused()
    expect(save).to_be_disabled()
    expect(save).to_have_attribute('tabindex', '-1')
    assert not page.evaluate(TAB_ORDER_GAPS, '#editor')['disabledReachable']
    # Hold the save until the checks below have run; a PATCH that reaches the route after the release still goes on.
    holding, held = [True], []

    def hold(route):
        if holding[0] and route.request.method == 'PATCH':
            held.append(route)
        else:
            route.continue_()
    page.route(re.compile(r'/api/skills/1/files/11$'), hold)
    page.get_by_role('textbox', name='File text').press('End')
    page.keyboard.type('x')
    expect(save).to_be_enabled()
    expect(save).to_have_attribute('tabindex', '0')
    save.click()
    expect(save).to_be_disabled()
    expect(page.get_by_role('textbox', name='File text')).to_have_attribute('readonly', '')
    holding[0] = False
    for route in held:
        route.continue_()
    expect(page.locator('#editor.modal-in')).to_have_count(0)


MODALS_SETTLED = """() => !document.querySelector('.modal-in, .popover, .dialog') && !document.querySelector('#workspace[inert]')"""


def rapid_dismissal(page, url, output, label):
    """Menus, forms, questions, the editor and the Library close however quickly they are dismissed, and focus
    returns to the control that opened them."""
    page.goto(url)
    expect(page.get_by_role('heading', name='Launch checklist')).to_be_visible()
    actions = button(page, 'Skill actions').filter(visible=True)
    # The menu opened and dismissed by the keyboard as fast as it can, then opened and dismissed in the same moment
    # (before Framework7 could open it), five times over each, then by pressing its button twice.
    for _ in range(5):
        actions.click()
        page.keyboard.press('Escape')
    expect(page.locator('[data-testid=skills-menu]')).to_have_count(0)
    expect(actions).to_be_focused()
    page.evaluate("""() => {
        const button = document.querySelector('[data-testid=skills-actions]');
        for (let i = 0; i < 5; i++) {
            button.click();
            document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        }
    }""")
    expect(page.locator('[data-testid=skills-menu]')).to_have_count(0)
    expect(actions).to_be_focused()
    actions.click()
    actions.click(force=True)
    expect(page.locator('.popover.modal-in')).to_have_count(0)
    # A choice pressed twice acts once.
    actions.click()
    copy = page.get_by_role('menuitem', name='Copy Text')
    page.evaluate("""() => { const item = [...document.querySelectorAll('[role=menuitem]')].find(e => e.textContent.includes('Copy Text'));
        item.click(); item.click(); }""")
    expect(page.get_by_test_id('skills-toast')).to_have_text('Copied')
    expect(copy).to_have_count(0)
    # A form dismissed while it is still opening, by Escape and by Cancel.
    for dismiss in ('Escape', 'Cancel', 'Escape'):
        page.evaluate("""dismiss => {
            document.querySelector('#add-skill').click();
            if (dismiss === 'Escape') document.querySelector('#prompt').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
            else document.querySelector('[data-testid=skills-prompt-cancel]').click();
        }""", dismiss)
        page.wait_for_function(MODALS_SETTLED)
        expect(page.locator('#add-skill')).to_be_focused()
    # A question dismissed as it opens keeps the skill, and returns focus to the menu's button.
    action(page, 'Delete Skill')
    page.keyboard.press('Escape')
    page.wait_for_function(MODALS_SETTLED)
    expect(actions).to_be_focused()
    expect(skill(page, 'launch-checks')).to_be_visible()
    # The editor chosen and cancelled in the same moment, and again once its Popup has finished opening.
    actions.click()
    expect(page.get_by_role('menuitem', name='Edit')).to_be_visible()
    page.evaluate("""() => {
        [...document.querySelectorAll('[role=menuitem]')].find(e => e.textContent.includes('Edit')).click();
        document.querySelector('[data-testid=skills-editor-cancel]').click();
    }""")
    page.wait_for_function(MODALS_SETTLED)
    expect(actions).to_be_focused()
    action(page, 'Edit')
    page.wait_for_timeout(500)
    page.keyboard.press('Escape')
    page.wait_for_function(MODALS_SETTLED)
    expect(actions).to_be_focused()
    # Discard asked while the editor's draft is open: Escape on the question keeps editing.
    action(page, 'Edit')
    page.get_by_role('textbox', name='File text').press('End')
    page.keyboard.type('draft')
    page.keyboard.press('Escape')
    expect(page.get_by_test_id('skills-question')).to_be_visible()
    page.keyboard.press('Escape')
    expect(page.get_by_test_id('skills-question')).to_have_count(0)
    expect(page.get_by_role('textbox', name='File text')).to_be_focused()
    page.keyboard.press('Escape')
    submit(page, 'Discard Changes')
    page.wait_for_function(MODALS_SETTLED)
    expect(actions).to_be_focused()
    # A new confirmation follows one that Framework7 closed and destroyed on its own.
    action(page, 'Copy Text')
    expect(page.locator('.toast.modal-in')).to_be_visible()
    page.wait_for_function("() => !document.querySelector('.toast')", timeout=6000)
    action(page, 'Copy Text')
    expect(page.locator('.toast.modal-in')).to_contain_text('Copied')
    # The Library over the list, opened and closed in the same moment.
    page.set_viewport_size(dict(width=834, height=1210))
    toggle = page.get_by_test_id('skills-library-toggle')
    expect(toggle).to_be_visible()
    page.evaluate("""() => { const toggle = document.querySelector('#library-toggle'); toggle.click(); toggle.click(); }""")
    page.wait_for_timeout(400)
    expect(page.get_by_test_id('skills-library')).to_be_hidden()
    toggle.click()
    page.keyboard.press('Escape')
    page.wait_for_timeout(400)
    expect(page.get_by_test_id('skills-library')).to_be_hidden()
    expect(toggle).to_be_focused()
    no_overflow(page)


def software_keyboard(page, url, output, label):
    """The editor keeps its text and caret above a software keyboard: a stand-in shrinks the visual viewport, as iOS
    does, while the layout viewport stays."""
    page.goto(url)
    phone = page.viewport_size['width'] < 700
    if phone:
        row(page, re.compile('^All Skills')).tap()
        skill(page, 'launch-checks').tap()
        button(page, 'Edit').filter(visible=True).tap()
    else:
        skill(page, 'launch-checks').click()
        action(page, 'Edit')
    draft = page.get_by_role('textbox', name='File text')
    expect(draft).to_be_focused()
    page.wait_for_timeout(500)
    draft.press('ControlOrMeta+End')
    page.keyboard.type('\n## Typed above the keyboard')
    height = page.viewport_size['height']
    keyboard = round(height * 0.45)
    page.evaluate("""visible => {
        Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: () => visible });
        window.visualViewport.dispatchEvent(new Event('resize'));
    }""", height - keyboard)
    page.wait_for_timeout(200)
    fit = page.evaluate("""() => {
        const form = document.querySelector('.skills-editor-form').getBoundingClientRect();
        const draft = document.querySelector('.skills-draft');
        const status = document.querySelector('[data-testid=skills-editor-status]').getBoundingClientRect();
        return { form: form.bottom, status: status.bottom, focused: document.activeElement === draft,
                 caret: draft.selectionStart, length: draft.value.length,
                 // At the end of the text, the field shows its last line: scrolled to the end, less its padding.
                 scrolled: draft.scrollTop + draft.clientHeight >= draft.scrollHeight - parseFloat(getComputedStyle(draft).paddingBottom) - 2 };
    }""")
    assert fit['form'] <= height - keyboard + 1 and fit['status'] <= height - keyboard + 1, (fit, height - keyboard)
    assert fit['focused'] and fit['caret'] == fit['length'] and fit['scrolled'], fit
    expect(draft).to_have_value(re.compile('Typed above the keyboard$'))
    if output:
        page.screenshot(path=output / f'{label}.png', animations='disabled', caret='hide')
    # The keyboard goes: the editor fills the window again.
    page.evaluate("""() => {
        delete window.visualViewport.height;
        window.visualViewport.dispatchEvent(new Event('resize'));
    }""")
    page.wait_for_timeout(200)
    assert page.evaluate("document.querySelector('.skills-editor-form').getBoundingClientRect().bottom") > height - keyboard + 50


def state_retention(page, url, output, label):
    """Turning a phone or a tablet keeps the open skill, file, mode and search."""
    page.goto(url)
    row(page, re.compile('^All Skills')).tap()
    expect(button(page, 'Find a skill')).to_have_count(0)
    expect(page.get_by_role('searchbox', name='Find a skill')).to_be_visible()
    page.get_by_role('searchbox', name='Find a skill').fill('launch')
    expect(skill(page, 'tidy-notes')).to_have_count(0)
    skill(page, 'launch-checks').tap()
    page.get_by_role('link', name='Open guides/review.md', exact=True).tap()
    tab(page, 'Source').tap()
    for width, height in ((874, 402), (402, 874), (1032, 1376), (1376, 1032), (402, 874)):
        page.set_viewport_size(dict(width=width, height=height))
        page.wait_for_timeout(300)
        expect(page.locator('#detail-heading')).to_have_text('guides/review.md')
        expect(tab(page, 'Source')).to_have_attribute('aria-selected', 'true')
        expect(page.locator('#skill-detail article')).to_contain_text('# Team review')
        no_overflow(page)
    page.get_by_test_id('skills-reader-back').tap()
    expect(page.locator('#detail-heading')).to_have_text('Skills')
    page.get_by_test_id('skills-reader-back').tap()
    expect(page.get_by_role('searchbox', name='Find a skill')).to_have_value('launch')
    expect(skill(page, 'tidy-notes')).to_have_count(0)
    expect(skill(page, 'launch-checks')).to_have_attribute('aria-current', 'true')


LONG_NAME = 'a-skill-with-the-longest-name-the-library-allows-for-a-skill-xyz'
LONG_PATH = 'guides/a/deeply/nested/folder/that/goes/on/and/on/release-notes-final.md'


def long_content(page, url, output, label, api):
    """Long names and paths are cut, never pushing the page sideways; the list and reader scroll inside their panes."""
    assert len(LONG_NAME) == 64
    api.skills[1]['name'] = LONG_NAME
    api.skills[1]['files'].append(api.file(1, 14, LONG_PATH, '# Notes\n'))
    for index in range(40):
        api.skills[100 + index] = {'id': 100 + index, 'name': f'zz-filler-{index:02}', 'files': [
            api.file(100 + index, 1000 + index, 'SKILL.md', '# Filler\n')]}
    page.goto(url)
    phone = page.viewport_size['width'] < 700
    if phone:
        row(page, re.compile('^All Skills')).click()
    target = skill(page, LONG_NAME)
    expect(target).to_be_visible()
    # The list scrolls in its pane to its last skill.
    scroller = page.locator('#skill-list')
    assert scroller.evaluate('element => element.scrollHeight > element.clientHeight')
    scroller.evaluate('element => { element.scrollTop = element.scrollHeight; }')
    expect(skill(page, 'zz-filler-39')).to_be_in_viewport()
    scroller.evaluate('element => { element.scrollTop = 0; }')
    title = target.locator('.item-title')
    assert title.evaluate('element => element.scrollWidth > element.clientWidth && getComputedStyle(element).textOverflow === "ellipsis"')
    target.click()
    hero = page.locator('.skills-hero-title')
    expect(hero).to_have_attribute('title', LONG_NAME)
    assert hero.evaluate('element => element.scrollWidth > element.clientWidth && getComputedStyle(element).textOverflow === "ellipsis"')
    # Properties names the skill in full.
    expect(page.locator('li.skills-field').filter(has_text='Name')).to_contain_text(LONG_NAME)
    # The path's folders are cut, its file name kept whole.
    path = page.get_by_role('link', name='Open ' + LONG_PATH, exact=True)
    tail = path.locator('.skills-path-tail')
    expect(tail).to_have_text('release-notes-final.md')
    assert tail.evaluate('element => element.scrollWidth <= element.clientWidth')
    assert path.locator('.skills-path-head').evaluate('element => element.scrollWidth > element.clientWidth')
    no_overflow(page)
    # The reader scrolls to the end of the skill, and a wide code block scrolls inside its own box.
    reader = page.locator('#skill-detail')
    reader.evaluate('element => { element.scrollTop = element.scrollHeight; }')
    expect(page.locator('#skill-detail pre')).to_be_in_viewport()
    assert page.locator('#skill-detail pre').evaluate('element => element.scrollWidth > element.clientWidth')
    no_overflow(page)
    if output:
        page.screenshot(path=output / f'{label}.png', animations='disabled', caret='hide')


def run(browser, public, artifacts):
    cases = [
        ('desktop-geometry', dict(width=1000, height=660), 'light', workspace_geometry),
        ('library-tag-legibility-light', dict(width=980, height=640), 'light', library_tag_legibility),
        ('library-tag-legibility-dark', dict(width=980, height=640), 'dark', library_tag_legibility),
        ('tablet-wide-geometry', dict(width=1032, height=1376), 'light', workspace_geometry),
        ('card-ipad', dict(width=1032, height=1376), 'light', card_geometry),
        ('card-iphone', dict(width=393, height=852), 'light', card_geometry),
        ('tablet-overlay-geometry', dict(width=834, height=1194), 'dark', workspace_geometry),
        ('phone-geometry', dict(width=402, height=874), 'light', workspace_geometry),
        ('phone-landscape-geometry', dict(width=852, height=393), 'dark', workspace_geometry),
        ('wide-light', dict(width=1032, height=1376), 'light', browse),
        ('phone-light', dict(width=402, height=874), 'light', touch_reading),
        ('tablet-dark', dict(width=820, height=1180), 'dark', tablet_library),
        ('minimum-dark', dict(width=360, height=420), 'dark', touch_reading),
        ('recovery', dict(width=1032, height=840), 'dark', recovery),
        ('author', dict(width=1032, height=840), 'light', author),
        ('focus-across-resize', dict(width=402, height=874), 'light', focus_across_resize),
        ('loading', dict(width=1032, height=1376), 'light', loading),
        ('framework7-ios-light', dict(width=1032, height=1376), 'light', framework7_ios),
        ('framework7-ios-dark', dict(width=402, height=874), 'dark', framework7_ios),
        ('keyboard-order', dict(width=1032, height=900), 'light', keyboard_order),
        ('disabled-states', dict(width=1032, height=900), 'dark', disabled_states),
        ('rapid-dismissal', dict(width=1032, height=900), 'light', rapid_dismissal),
        ('software-keyboard-phone', dict(width=402, height=874), 'light', software_keyboard),
        ('software-keyboard-landscape', dict(width=874, height=402), 'dark', software_keyboard),
        ('software-keyboard-tablet', dict(width=834, height=1210), 'light', software_keyboard),
        ('state-retention', dict(width=402, height=874), 'dark', state_retention),
        ('long-content-phone', dict(width=402, height=874), 'light', long_content),
        ('long-content-wide', dict(width=1032, height=1376), 'dark', long_content),
        # The review sizes in both appearances, and the prototype's breakpoints either side.
        *[(f'review-{width}x{height}-{theme}', dict(width=width, height=height), theme, workspace_geometry)
          for width, height in ((402, 874), (874, 402), (834, 1210), (1032, 1376), (1280, 900)) for theme in ('light', 'dark')],
        *[(f'breakpoint-{width}', dict(width=width, height=900), 'light', workspace_geometry) for width in (699, 700, 899, 900)],
    ]
    failures = []
    for label, viewport, theme, check in cases:
        touch = check in (tablet_library, touch_reading, card_geometry, software_keyboard, state_retention) or (
            check == workspace_geometry and label != 'desktop-geometry' and not label.startswith('breakpoint'))
        context = browser.new_context(viewport=viewport, color_scheme=theme, has_touch=touch)
        context.set_default_timeout(4000)
        page = context.new_page()
        page.add_init_script("""Object.defineProperty(navigator.clipboard, 'writeText', {
            value: async text => { window.copiedSkillText = text; }
        });""")
        errors = []
        failed_assets = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('response', lambda response: failed_assets.append(response.url)
                if response.status >= 400 and '/api/' not in response.url else None)
        api = CardSkills() if check == card_geometry else Skills()
        try:
            with serve(public, api) as url:
                if check in (browse, tablet_library):
                    check(page, url)
                elif check in (recovery, author, library_tag_legibility):
                    check(page, url + '/', api)
                elif check == long_content:
                    check(page, url + '/', artifacts, label, api)
                else:
                    check(page, url + '/', artifacts, label)
            assert not (api.unexpected or errors or failed_assets), (api.unexpected, errors, failed_assets)
            print(f'PASS {label}')
        except Exception as failure:
            if artifacts:
                page.screenshot(path=artifacts / f'{label}-failed.png', timeout=4000)
            failures.append(f'{label}: {failure}\nAsset failures: {failed_assets}\nScript errors: {errors}')
        finally:
            context.close()
    if failures:
        raise AssertionError('\n\n'.join(failures))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--browser', choices=('chromium', 'webkit'), required=True)
    parser.add_argument('--public-dir', type=Path, required=True)
    parser.add_argument('--artifacts', type=Path)
    parser.add_argument('--executable', type=Path, help='Optional local browser binary')
    options = parser.parse_args()
    if options.artifacts:
        options.artifacts.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = getattr(playwright, options.browser).launch(executable_path=options.executable)
        try:
            run(browser, options.public_dir, options.artifacts)
        finally:
            browser.close()


if __name__ == '__main__':
    main()
