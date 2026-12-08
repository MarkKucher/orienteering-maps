# Map preparation demo

Start the frontend and open **Sources**. [Local setup](../README.md#run-locally)

## Get the two source layers

1. Select **From coordinates**. For a first run, leave the preset Bratislava area and the scale at **1:4000**.
2. Select **Centre point** to enter a latitude, longitude and paper size. The sheet size and map scale set the ground coverage. To specify the area directly, use **Rectangle edges** and enter its four edges as decimal degrees.
3. Check the estimated ground dimensions and select **Fetch and open alignment**. The browser requests OSM data and a Slovak orthophoto for the same rectangle.

For a classroom demo, also bring a pair of local files covering the same area. Use **From files**, choose an OSM XML extract (`.osm` or `.xml`) and a JPEG, PNG or WebP aerial image, then select **Load and open alignment**. Use an image with roughly the same extent as the OSM data to make the initial overlay easier to adjust.

## Align the layers

1. In **Zarovnávač**, find a landmark visible in both layers, such as a road junction or the corner of a building.
2. Choose **Aerial photo** or **OSM vectors** under **Adjust layer**. Left-drag to move the chosen layer. Right-drag to pan the view, scroll to zoom, and use **Fit** to return to the opening view.
3. Use the east and north offsets for adjustments in metres, rotation for clockwise degrees, and layer scale for a size multiplier. Lower the opacity if a landmark is hard to see. Check a second landmark to see whether the adjustment works across the area.
4. Select **Save alignment JSON**. Keep it with the original input files or a record of the coordinate selection. Open **Sources**, load the same area, and choose the saved file under **Alignment JSON (optional)** to restore the adjustments.

At 1:4000, 1 mm on paper represents 4 m on the ground. You can point to the map scale in the overlay footer while zooming the canvas or adjusting a layer. Each of those controls has its own effect.

The current demo ends with saving and reopening the alignment. [Planned workflow](architecture.md#planned-modules)
