# Кутија | Kutija

Download the repository, extract the folder and open **index.html** in Chrome or Edge. The self-contained file works offline. No install, server, account or internet connection is required. New designs start with unprinted kraft board. The app restores your latest draft when available.

![Shipping flaps and a lift-off gift lid opening and unfolding](Kutija-openings.webp)

## Two-minute demonstration

1. Start with a clean box. If an earlier draft opens, use **Мои дизајни** → **Нова празна кутија**. For a bakery walkthrough, use **Мои дизајни** → **Вчитај датотека** and choose **Examples/Cake.json**. The three optional examples are fictional and use unconfirmed measurements.
2. In **Кутија**, set the height to 180 mm, then 210 mm to allow for decorations. Use the information icon for the measuring diagram. Rotate the box and check the front message and lid. The example requests 100 pieces.
3. Click a face on the 3D model or use one of the six face buttons. Under **Дизајн**, add any number of separate text or image layers. Drag each layer directly on the 3D box. Choose **Страна** for a single face or **Расклоп** for the whole unfolded box. Base colour applies to faces without overrides. Changes to the dotted background affect only the scene.
4. In **Детали**, explain the product, clearance, printing, material preference, delivery and timing. What the estimator needs to confirm stays visible in the request.
5. **Преглед на барање** opens the unsent draft. Check the print previews. Choose **Печати / PDF** to print or save locally. Original artwork files must be provided separately if a future job is agreed.
6. **Мои дизајни** → **Зачувај верзија** keeps a snapshot and advances the working version. **Копирај** creates a fresh request from a saved snapshot, with a new ID and no requested date. Recheck quantity, material and timing. A local ID is not a factory order number.

The other walkthroughs are **Examples/Pizza.json** and **Examples/Shipping.json**. To replay historical work, clear the design first. Only use anonymised details and stick to what the buyer initially provided.

## Open and unfold

Choose a box under **Тип на кутија**, then use **Отвори** and **Затвори** to open and close it. Drag bare cardboard to look inside. Switch to **Расклоп** to see the same panels laid out flat.

| Box | Opening | Flat preview |
| --- | --- | --- |
| Shipping · Поштенска кутија | The outer flaps lift first, followed by the two inner flaps. | A four-wall strip with a glue tab and four flaps at each end |
| Pizza · Кутија за пица | The lid hinges at the rear, carrying the side wings and front tuck. | A connected tray and lid with roll-in sides, tabs and vent marks |
| Cake · Кутија за торта | The top lifts and the side flaps swing away before the front drops for loading. | A connected tray with a fold-down front, side flaps and lid |
| Gift · Кутија за подарок | The shallow lid lifts clear, moves aside and rests next to the base. | Two separate pieces for the lid and tray |
| Custom · Кутија по мерка | Choose **Начин на отворање** to try any of the four mechanisms above or a tuck-end carton. | The default carton has opposing top and bottom tucks, side flaps and a glue tab. |

- Solid outlines show cuts. Dashes show folds. Hatching marks the glue strip or the area hidden by a gift lid. Names on empty panels are guides and do not print. The manufacturer supplies the final cutting template.
- Shipping artwork divides along the meeting edges of the outer flaps. The upper band of gift-box side artwork travels with the lid. Each design remains a single editable layer. **Страна** shows the join on the assembled face.
- Click a panel on the sheet to edit it. Printing on the back may be upside down on the sheet so it reads upright after folding. Click **3D** to fold it back. The app respects the system setting for reduced motion.

## Moving artwork across edges

- Drag text or an image directly onto another visible face in 3D or on the sheet. The layer moves with you, scaling down only if needed to fit. Drag it onto a face button at the bottom to centre it on a hidden side. One undo reverses the whole drag.
- For a continuous print, select the layer, enable **Преку рабовите** and drag it to an edge. You can grab either part. Its centre determines which face owns the layer. Both parts share the same text, colour, size and rotation. Switch wrapping off to fit it inside the owning face.
- Wrapping reaches the immediately adjacent faces. Oversized artwork is clipped at their far edges. Check corners where three faces meet and joins that separate when unfolded. Visible continuations print below each receiving panel’s own layers. The request identifies these continuations. A supplier should check alignment and allowance for board thickness before printing.

## Layer editing

- **Додај текст** creates a blank layer. Type multiple lines and set font, weight, italic, colour and alignment independently.
- **Додај слики** supports multiple PNG or JPEG files at once. You can also drop or paste images. **Замени слика** replaces only the selected image.
- Under **Слоеви** the top row prints in front. Select the row to edit it. Use the arrows to reorder, the eye to hide or show, overlapping squares to duplicate, the cube to copy or move to another face and the bin to delete. Hidden layers stay in the editable design and are excluded from print.
- Drag artwork on any visible 3D face to move it. A selected layer has white corner handles for scaling and an orange circular handle for rotation. Hold Shift while rotating for 15° steps. These controls also work in **Страна** and **Расклоп**. Numeric controls also adjust size, angle, X/Y and opacity. In flat view, focus the canvas to nudge the current layer with the arrow keys. Ctrl+D duplicates it. Delete removes it.
- Use **Исчисти ја оваа страна** to clear the selected face. **Исчисти ги сите страни** clears all artwork and face overrides while keeping the dimensions and request details.

## Controls and storage

- Drag bare cardboard or the surrounding background in 3D to orbit at fixed scale with a level horizon, or focus the canvas and press the arrow keys. The 3D angle and zoom are preserved across flat editing and reloads in the same tab when session storage is available. Use the mouse wheel, +/−, or a two-finger pinch to zoom. Click the percentage for 100%. The circular arrow resets the camera.
- In flat view drag empty space to pan while zoomed. Shift-drag pans even over artwork. The expand icon enlarges the canvas. Escape closes it.
- Use the toolbar arrows to undo and redo changes. Ctrl+Z and Ctrl+Y work outside input fields.
- When local storage is available, the draft and images stay in the browser profile. A different file path, private browsing or cleared site data can lose access. Avoid simultaneous edits in two tabs. **Преземи датотека** exports a portable JSON backup, including uploaded images. Treat it as a private file. Delete saved versions with their bin buttons. To replace the working draft, start a new blank box.
- Limits are editor safeguards only. Each dimension accepts 1–3,000 whole mm. Quantity accepts 1–1,000,000 whole pieces. Each PNG/JPEG file is limited to 5 MB and 24 megapixels. There is no fixed layer count. Available memory and browser storage limit very large designs. The new JSON format reads older v2 files and stores repeated image data once. Files, end devices and memory availability can affect performance.

The model shows rectangular outer faces using the requested internal proportions. Board thickness, clearances, seams, colour reproduction, handles, inserts and cutouts require real templates and factory approval. The 3D view, unfolded preview and A4 summary illustrate intent. The app has no submission endpoint, live pricing, account, payment, or production queue.

## Meeting materials

- **Advisory/Kutija-pilot.pdf** contains the segment recommendation, a Macedonian pitch, five questions, operating steps, illustrative costs, proposed 30-day plan and two worksheets.
- **Advisory/MKD-calculator.html** compares a first job and repeat under editable, invented terms. Print to retain a scenario. No pricing data flows to the editor.

## Source and checks

Edit the shell, CSS or scripts in **src** and run `node src/build.cjs` from this folder to recreate the portable index.html. It uses Node built-ins only. **src/meeting.html** is the meeting pack source. Print it on A4 with backgrounds and without browser headers or footers. The cover uses an actual canvas rendering from the app.

Browser checks used Playwright with Chrome in offline mode. Tested the five category summaries, all six faces, tall dimensions, bakery resize, PNG/JPEG files, local recovery, version copy, invalid data, undo/redo, A4 printing, emulated touch and small-screen layouts. Additional checks covered the 12 shared edges in each direction on all five presets, cross-face dragging, hidden-face drops, wrapped print previews, animated opening, unfolding and reduced motion. Geometry checks covered 35 combinations of dimensions and opening styles, including print coverage, reversed faces and overlapping pieces. Real devices and factory jobs remain untested.
