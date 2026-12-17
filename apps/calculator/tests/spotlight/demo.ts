// The Spotlight walkthrough of Calculator in the dev launcher. It uses only the locator methods Spotlight documents
// (skills/spotlight/SKILL.md): test IDs, waitFor, innerText, hover, click, type and press. The arithmetic is harmless
// and no data is stored.
type Locator = {
  waitFor(options?: { state?: "visible" | "hidden", timeout?: number }): Promise<void>
  filter(options: { hasText: string }): Locator
  innerText(): Promise<string>
  hover(): Promise<void>
  click(): Promise<void>
  type(text: string): Promise<void>
  press(key: string): Promise<void>
}

type DemoContext = {
  // The shared launcher passes a Spotlight locator scoped to the Calculator window.
  app: { getByTestId(id: string): Locator }
  capture: {
    caption(text: string): Promise<void>
    wait(ms: number): Promise<void>
  }
  // A recorder that can reach the launcher passes this: it goes to the Home Screen and opens Calculator again.
  home?: () => Promise<void>
}

const KEYS: Record<string, string> = {
  "0": "digit-0", "1": "digit-1", "2": "digit-2", "3": "digit-3", "4": "digit-4",
  "5": "digit-5", "6": "digit-6", "7": "digit-7", "8": "digit-8", "9": "digit-9",
  "+": "op-plus", "−": "op-minus", "×": "op-multiply", "÷": "op-divide",
  "=": "equals", "C": "clear", "⌫": "backspace",
}

export default async function demo({ app, capture, home }: DemoContext) {
  const result = app.getByTestId("calculator-result")
  const working = app.getByTestId("calculator-caption")
  async function check(expected: string, expectedWorking?: string) {
    await result.filter({ hasText: expected }).waitFor({ timeout: 10000 })
    const actual = (await result.innerText()).trim()
    if (actual !== expected) throw Error(`Expected ${expected}, saw ${actual}`)
    const shown = (await working.innerText()).trim()
    if (expectedWorking !== undefined && shown !== expectedWorking) {
      throw Error(`Expected the working ${expectedWorking}, saw ${shown}`)
    }
  }
  async function press(caption: string, ...keys: string[]) {
    for (const key of keys) {
      const button = app.getByTestId(`calculator-key-${KEYS[key]}`)
      await button.hover()
      // Repeating the caption repaints the pointer after it moves inside the iframe (flying-dice/spotlight#2).
      await capture.caption(caption)
      await button.click()
    }
  }

  await check("0")
  await press("7 × 6", "7", "×", "6", "=")
  await check("42", "7 × 6")
  await capture.wait(900)

  // Story 003: correct an entry without starting over.
  await press("Add 25 to it", "+", "2", "5")
  await check("25")
  await press("Wrong number: C clears only the entry, and + stays", "C")
  await check("42", "42 +")
  await capture.wait(700)
  await press("Type 19, then Backspace fixes the last digit", "1", "9", "⌫")
  await check("1")
  await press("42 + 18", "8", "=")
  await check("60", "42 + 18")
  await capture.wait(900)

  // Story 005: the keyboard, with a key still focused.
  const equals = app.getByTestId("calculator-key-equals")
  await capture.caption("On the keyboard: ÷ 4, then Enter")
  await equals.type("/4")
  await equals.press("Enter")
  await check("15", "60 ÷ 4")
  await capture.wait(900)

  if (home) {
    await capture.caption("Home, then back to Calculator")
    await home()
    await check("15", "60 ÷ 4")
    await capture.caption("Calculator kept its answer")
    await capture.wait(1200)
  }
  await capture.caption("")
}
