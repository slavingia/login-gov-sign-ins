# Date field with real screen readers

Checks GSA-TTS/identity-idp#14238. It types a birth date into the single date field, before and after that change, with real NVDA (Windows, Chromium) and real VoiceOver (macOS, Safari) running on temporary GitHub machines, and records what each one said after every key.

The pages use the HTML that `MemorableDateComponent` renders and the field's real script, without the rest of the page or its styles. All dates are made up.
