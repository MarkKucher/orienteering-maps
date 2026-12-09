# Map preparation demo

Start the frontend and open **Sources**. [Local setup](../README.md#run-locally)

## Get the two source layers

1. Select **From coordinates**. For a first run, leave the preset Bratislava area and the scale at **1:4000**.
2. Select **Centre point** to enter a latitude, longitude and paper size. The sheet size and map scale set the ground coverage. To specify the area directly, use **Rectangle edges** and enter its four edges as decimal degrees.
3. Check the estimated ground dimensions and select **Fetch and open alignment**. The browser requests OSM data and a Slovak orthophoto for the same rectangle.

For a classroom demo, also bring a pair of local files covering the same area. Use **From files**, choose an OSM XML extract (`.osm` or `.xml`) and a JPEG, PNG or WebP aerial image, then select **Load and open alignment**. Use an image with roughly the same extent as the OSM data to make the initial overlay easier to adjust.

## Align the layers

1. In **Zarovnávač**, find a landmark visible in both layers, such as a road junction or the corner of a building.
2. Choose **Aerial photo** or **OSM vectors** under **Adjust layer**. Left-drag to move the chosen layer. Pan the view with a two-finger touchpad swipe or a right-drag. If a swipe zooms on your setup, hold **Shift** while swiping to pan. Spread two fingers to zoom in and pinch them together to zoom out. The mouse wheel and **+** and **−** buttons also zoom. **Fit** returns to the opening view.
3. Use the east and north offsets for adjustments in metres, rotation for clockwise degrees, and layer scale for a size multiplier. Lower the opacity if a landmark is hard to see. Check a second landmark to see whether the adjustment works across the area.
4. Select **Save alignment JSON**. Keep it with the original input files or a record of the coordinate selection. Open **Sources**, load the same area, and choose the saved file under **Alignment JSON (optional)** to restore the adjustments.

At 1:4000, 1 mm on paper represents 4 m on the ground. You can point to the map scale in the overlay footer while zooming the canvas or adjusting a layer. Each of those controls has its own effect.

## Split and classify sections

1. Select **Continue to Rozbíjač** from Zarovnávač. The editor uses the same loaded sources and alignment.
2. Click a section or pick it from the **Section** list. If you are using the Petržalka practice files from the prototype, try the park with ID `way/405922077`.
3. Choose **Draw a cut**. Click just outside the section on each side so the straight line crosses its outer boundary twice. Keep the line clear of holes such as courtyards. Zoom or pan to see where to place the two clicks.
4. Choose one of the resulting pieces and change its **Section type** to a class such as **Paving**, **Forest** or **Open land with trees**. **Undo last edit** steps back through cuts and classifications.
5. Select **Save sections GeoJSON** and keep it alongside the original inputs and your alignment JSON. The downloaded file contains geographic polygons with the chosen classes and OSM source IDs.

## Preview and export to Mapper

1. Select **Continue to Vyplňovač**. The map uses the current workspace sections and draws roads, paths and waterways from the OSM extract.
2. To demonstrate using a saved file, select **Load sections GeoJSON** and pick `sections.geojson`. Keep the original OSM extract, aerial image and alignment loaded. **Use workspace sections** switches back to the current Rozbíjač edits.
3. Use the **Aerial image**, **OSM vectors** and **Drawn map** opacity sliders to compare the layers. Set the first two to 0% and the drawn map to 100% to review the vectors. The sliders affect the browser preview.
4. Choose **Export Mapper file (.xmap)**. In OpenOrienteering Mapper, use **File → Open** and pick the downloaded file. The area and line objects are editable, and the export uses the scale shown in the preview. [Mapper File menu](https://www.openorienteering.org/mapper-manual/pages/file_menu.html)

The export is a draft with a small symbol palette. Check the mapped surfaces and symbol choices before using it as a finished map.
