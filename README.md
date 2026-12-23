# Кутија | Kutija

Download the repository, extract the folder and open **index.en.html** for English or **index.html** for Macedonian in Chrome or Edge. Each HTML file is a complete portable editor. Use **EN / МК** in the header to switch in place. Your artwork, project name, notes and undo history stay intact. The entry file determines the language on reload. The self-contained file works offline. No install, server, account or internet connection is required. New designs start with unprinted kraft board. The app restores your latest draft when available.

![Shipping flaps and a lift-off gift lid opening and unfolding](Kutija-openings.webp)

## Wrap a single image around the box

1. Choose **Design → Images**, paste an image or drop it on any panel. Each new image fits inside the selected panel at its original proportions. Uploading from the initial 3D overview centers it on the front wall. Select the lid or bottom explicitly to put artwork there. To try a finished design, open **My designs → Open file** and choose [Examples/English/Wrap.json](Examples/English/Wrap.json). Its original artwork is [Panorama.svg](Examples/Panorama.svg).
2. Drag the image across any wall, the lid or the bottom in 3D or on the unfolded dieline. Rotate the box to see the underside, or use **Dieline** to reach both ends at once. Corner handles scale it proportionally. Midpoint handles resize its width or height independently. **Width** and **Offset** are percentages of the full perimeter. The strip shows the four panels in order and reverses for inside printing. Drag it to reposition the image. **Keep proportions** restores the source aspect ratio.
3. Open **Dieline and guides → 4-side wrap template · SVG** for an exact-size strip, including panel boundaries. Its width is twice the sum of length and width, and its height matches the box. Remove the guide group before uploading your artwork. Match the left and right edges in your source image if you want an invisible seam.
4. Inspect the unfolded dieline and the folded 3D view. Every visible part of the image edits the same layer. Drag over a corner to cover three faces together. The face you approach from stays fixed as the artwork folds across its two edges. The other two faces meet at a seam, so check that join in 3D before printing. Changing the box dimensions recalculates the wall widths. **Fit** places the image within the start panel with its original proportions. **Full size** stretches the image to fill all four walls.

## Studio workflow

For a worked example, choose **My designs → Open file** and select **Examples/English/Cake.json**, **Pizza.json** or **Shipping.json**. These are fictional requests.

1. **Box → Suggest a box** uses local product keywords and editable starting measurements to suggest a style, board and finish. Choose a quantity and apply the plan in one step. **Find a size** accepts mm, cm or inches. You can paste a size like `2 × 2 × 4.5 in` into the search field. Enter product measurements and a gap per edge. The editor rounds required dimensions up to whole millimeters. Search the 15 sample formats, including five pizza sizes, or apply just the dimensions. Presets change the style, size and suggested board. The outside size is a simple estimate using twice the board thickness.
2. **Design → Outside / Inside** edits six separate faces per surface. Choose a panel, add text, images, a shape, stripes, dots or a UPC-A code. Templates add editable layers, including a coordinated four-panel design and a supplement facts placeholder. Replace sample copy and check the final layout with your printer. Supply your own barcode numbers and verify them on a printed sample. System fonts may vary between machines. **Fit** keeps proportions. **Stretch** fills the panel. The palette stores up to 12 recent HEX colors. Applying a saved swatch sets the current panel color.
3. **Dieline and guides** adjusts tab depth as a percentage of the style default. Custom tuck-end boxes can use straight or reverse tucks. Set safe and bleed guides in mm. Download blank SVG, PDF or DXF, or a PDF/SVG proof with panel images and vector contours. The PDF uses the template dimensions. Use actual size if printing a mockup. SVG includes safe and bleed guides. PDF and DXF show cuts and creases. The pink band marks the bleed area. Artwork SVGs and PDFs extend solid background ink into that area. Images and text stop at the cut. Glue tabs stay bare.
4. **Import dieline** restores structural settings from this editor’s own PDF, SVG and DXF templates. For other vector files, the editor can estimate a tuck-end carton from four parallel creases with matching endpoints and alternating wall widths. Use DXF LINE entities on a FOLD, SCORE, CREASE or BEND layer, SVG straight segments in a named crease group or with dashed strokes, or dashed vector strokes on page one of a PDF. Check the inferred length, width, height and tabs. This does not reproduce arbitrary cutting paths. **Full dieline artwork** fits a single image to the sheet bounds including margins, then crops the six principal panels. Remove all guides from the source art first. Auxiliary flaps stay unprinted.
5. Use the sliders icon by **Open** to scrub opening and unfolding, show dimensions or print guides, or enable a live 3D inset while editing flat. The camera downloads a clean 2400 × 1800 PNG with your backdrop. **Spin** stops when you drag the box.
6. In **Details**, choose stock, finish, spot ink request, die method, window, proof type, packing, food contact and delivery preferences. The simulated window and gloss are illustrative. Metallic inks and CMYK/Pantone notes are production requests. They are not color-managed output.
7. **Price** compares quantities including a one-box sample. Click a row to set quantity. **Edit costs** controls the illustrative board, ink, setup, assembly, tooling, waste and VAT inputs. Changing stock resets the board rate. Enter freight manually under **Delivery details**. Pickup removes freight. **Share configuration** copies a code for another user to paste in this same dialog. It excludes designs, prices, contact information and comments. Share a JSON file to transfer artwork.
8. **Add to basket** saves an independent copy of a design and its estimate for local comparison, printing or reuse. Each entry includes its own setup and delivery. It stays in browser storage when available. Download each JSON separately for backup. No payment or order is taken.
9. **Design → Preflight** counts potential issues while you work. Click a layer warning to open the affected panel. **Review request → Preflight** flags image density below the 300 ppi target, small text, matching ink and board, sample text, safe-area crossings and window conflicts. These are partial checks. Review joins, legibility, claims and artwork by hand. **Confirm locally** adds a dated note to the draft. Edits clear it. Anyone who edits a backup can change this note. **Print / PDF** makes a separate A4 quote request, including both printed sides and the estimate.

### Sample pricing

All cost figures are invented examples in MKD. Panel and flap area uses the unfolded polygons plus editable waste. The price uses this area for board, print per active side, coating and metallic ink, then adds unit assembly and extras. Variable costs receive a 3%, 8%, 13% or 18% discount at 100, 250, 500 or 1,000 pieces. Express multiplies variable cost by 1.25 and economy by 0.93. Fixed setup, new tooling, proof fees and freight are added before the entered VAT rate. Unit price is the total divided by quantity, rounded for display. Timing skips weekends only. There is no supplier, transport, holiday or live tax feed. Defaults and example surcharges are in `src/options.js` and `src/pricing.js`.

### Македонски

Отвори **index.html**. Одбери **Дизајн → Слики**. Сликата се поставува во средината на избраната страна со зачувани пропорции. Од почетниот 3Д приказ се поставува на предниот ѕид. Можеш да ја влечеш преку сите четири ѕидови, капакот и дното во 3Д или на расклопениот крој. Повлечи ја преку агол за да опфати три страни одеднаш. Пред печатење провери го спојот меѓу двете соседни страни. Влечи ја за да ја поместиш, влечи ги аглите за промена на големината или средните точки за промена на ширината или висината. Примерот [Wrap.json](Examples/Wrap.json) се отвора преку **Мои дизајни**. Одбери **Кутија → Големини и препорака** за примерни мерки. Во **Дизајн** избери **Однадвор** или **Одвнатре**, па додади текст, слика, форма или баркод. **Крој и водилки** ги содржи шаблоните и поставките за јазичињата. Во **Детали** избери картон и завршница. Во **Цена** можеш да менуваш примерни тарифи и да споредиш повеќе дизајни во **Корпа за понуда**. Во **Преглед на барање** провери го печатот и преземи копија. Цените и кроевите се приближни. Ништо не се испраќа до производителот.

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

- Drag text or an image directly onto another visible face in 3D or on the sheet. The artwork keeps its size as you drag it across a fold. Drag it onto a face button at the bottom to centre it on a hidden side. One undo reverses the whole drag.
- Artwork automatically wraps onto adjacent faces when it crosses an edge. Drag either part to move the entire layer. Its centre determines which face owns it. Use **Fit** (**Вклопи**) to centre the artwork within that face.
- Wall images continue around the full perimeter. Text, shapes and images on the lid or bottom continue onto immediately adjacent faces. These layers are clipped at their far edges. Check corners where three faces meet and joins that separate when unfolded. Visible continuations print below each receiving panel’s own layers. The request identifies these continuations. A supplier should check alignment and allowance for board thickness before printing.

## Layer editing

- **Додај текст** creates a blank layer. Type multiple lines and set font, weight, italic, colour and alignment independently.
- **Додај слики** supports PNG, JPEG, WebP, self-contained SVG and the first page of PDF or PDF-compatible AI. Vector files are rasterized for preview. Outlined text and embedded resources give more predictable results. You can also drop or paste images. **Замени слика** replaces only the selected image.
- Under **Слоеви** the top row prints in front. Select the row to edit it. Use the arrows to reorder, the eye to hide or show, overlapping squares to duplicate, the cube to copy or move to another face and the bin to delete. Hidden layers stay in the editable design and are excluded from print.
- Drag artwork on any visible 3D face to move it. A selected layer has white corner handles for scaling and an orange circular handle for rotation. Hold Shift while rotating for 15° steps. These controls also work in **Страна** and **Расклоп**. Numeric controls also adjust size, angle, X/Y and opacity. In flat view, focus the canvas to nudge the current layer with the arrow keys. Ctrl+D duplicates it. Delete removes it.
- Use **Исчисти ја оваа страна** to clear the selected face. **Исчисти ги сите страни** clears all artwork and face overrides while keeping the dimensions and request details.

## Controls and storage

- Drag bare cardboard or the surrounding background in 3D to orbit at fixed scale with a level horizon, or focus the canvas and press the arrow keys. The 3D angle and zoom are preserved across flat editing and reloads in the same tab when session storage is available. Use the mouse wheel, +/−, or a two-finger pinch to zoom. Click the percentage for 100%. The circular arrow resets the camera.
- In flat view drag empty space to pan while zoomed. Shift-drag pans even over artwork. The expand icon enlarges the canvas. Escape closes it.
- Use the toolbar arrows to undo and redo changes. Ctrl+Z and Ctrl+Y work outside input fields.
- When local storage is available, the draft and images stay in the browser profile. A different file path, private browsing or cleared site data can lose access. Avoid simultaneous edits in two tabs. **Преземи датотека** exports a portable JSON backup, including uploaded images. Treat it as a private file. Delete saved versions with their bin buttons. To replace the working draft, start a new blank box.
- Limits are editor safeguards only. Each dimension accepts 1–3,000 whole mm. Quantity accepts 1–1,000,000 whole pieces. Source files are limited to 10 MB each. Raster images have a 24-megapixel cap. Large, complex, encrypted or externally linked documents may fail to load. SVG and PDF imports are flattened to PNG and can also hit the size cap. There is no fixed layer count. Available memory and browser storage limit very large designs. JSON v4 reads older v2 and v3 files and stores repeated image data once. Files, end devices and memory availability can affect performance.

The model shows rectangular outer faces using the requested internal proportions. Board thickness, clearances, seams, colour reproduction, handles, inserts and cutouts require real templates and factory approval. The 3D view, unfolded preview and A4 summary illustrate intent. The app has no submission endpoint, live pricing, account, payment, or production queue. The quote basket and local review are for planning only.

## Meeting materials

- **Advisory/Kutija-pilot.pdf** contains the segment recommendation, a Macedonian pitch, five questions, operating steps, illustrative costs, proposed 30-day plan and two worksheets.
- **Advisory/MKD-calculator.html** compares a first job and repeat under editable, invented terms. Print to retain a scenario. No pricing data flows to the editor.

## Source and checks

Edit the shell, CSS or scripts in **src** and run `node src/build.cjs` from this folder to recreate both portable HTML files. The build uses Node built-ins only. Keep user-facing strings in Macedonian in the source, add English entries to `src/en.json`, and use `T(...)` for dynamic labels. The HTML labels are translated at mount time. Never translate a user-provided value.

PDF import uses the unmodified browser modules of [Mozilla PDF.js](https://github.com/mozilla/pdf.js), package `pdfjs-dist` 6.5.438 under the [Apache 2.0 license](src/vendor/pdfjs/LICENSE). The build embeds compressed modules and the license. These modules load locally when a PDF is opened. Use a recent Chromium-based browser for this feature.

**src/meeting.html** is the meeting pack source. Print it on A4 with backgrounds and without browser headers or footers. The cover uses an actual canvas rendering from the app.

For a local check of the portable builds, bilingual strings, wall order, artwork placement and structural parameters, run `node --test tests/editor.test.cjs`.

Original editor checks used Playwright with Chrome in offline mode. Tested the five category summaries, all six faces, tall dimensions, bakery resize, PNG/JPEG files, local recovery, version copy, invalid data, undo/redo, A4 printing, emulated touch and small-screen layouts. Additional checks covered the 12 shared edges in each direction on all five presets, cross-face dragging, hidden-face drops, wrapped print previews, animated opening, unfolding and reduced motion. Geometry checks covered 35 combinations of dimensions and opening styles, including print coverage, reversed faces and overlapping pieces. Real devices and factory jobs remain untested.
