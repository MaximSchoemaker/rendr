
import { createAnimationFrameParameter, createParameter, createSketch } from "../../rendr/rendr";
import { createColor, LayoutType, lerp, mod, n_arr } from "../../rendr/utils";

const GLOBAL_FRAMES = 1000;
const GLOBAL_FPS = 0.25;

const SCALE = 4;

// ... square ...
// const WIDTH = 1080 * SCALE;
// const HEIGHT = 1080 * SCALE;

// ... portraid ...
// const WIDTH = 1080 * SCALE;
// const HEIGHT = 1920 * SCALE;

// ... landscape ...
const WIDTH = 1920 * SCALE;
const HEIGHT = 1080 * SCALE;

// ... fit screen ...
// const WIDTH = window.innerWidth * SCALE;
// const HEIGHT = window.innerHeight * SCALE;

// ... video ...
const LOOPS = 1;

type Props = {
    REALTIME?: boolean;
    ANIMATION?: boolean;
    VIDEO?: boolean;
}

type Layout = ReturnType<typeof makeLayout>;

function makeLayout(type: LayoutType, start_x: number, start_y: number, end_x: number, end_y: number) {
    const width = end_x - start_x;
    const height = end_y - start_y;

    switch (type) {
        case "stretch":
            const size = Math.min(width, height);
            return {
                getX: (x: number) => lerp(x, start_x, end_x),
                getY: (y: number) => lerp(y, start_y, end_y),
                getWidth: (w: number) => lerp(w, 0, width),
                getHeight: (w: number) => lerp(w, 0, height),
                getSize: (s: number) => lerp(s, 0, size),
                start_x,
                start_y,
                end_x,
                end_y,
            }
        case "fit": {
            const size = Math.min(width, height);
            const offset_x = (width - size) / 2;
            const offset_y = (height - size) / 2;
            return {
                getX: (x: number) => lerp(x, start_x, start_x + size) + offset_x,
                getY: (y: number) => lerp(y, start_y, start_y + size) + offset_y,
                getWidth: (w: number) => lerp(w, 0, size),
                getHeight: (w: number) => lerp(w, 0, size),
                getSize: (s: number) => lerp(s, 0, size),
                start_x,
                start_y,
                end_x,
                end_y,
            }
        }
        case "fill": {
            const size = Math.max(width, height);
            const offset_x = (width - size) / 2;
            const offset_y = (height - size) / 2;
            return {
                getX: (x: number) => lerp(x, start_x, start_x + size) + offset_x,
                getY: (y: number) => lerp(y, start_y, start_y + size) + offset_y,
                getWidth: (w: number) => lerp(w, 0, size),
                getHeight: (w: number) => lerp(w, 0, size),
                getSize: (s: number) => lerp(s, 0, size),
                start_x,
                start_y,
                end_x,
                end_y,
            }
        }
        default:
            throw new Error(`Unknown layout type: ${type}`);
    }
}

function layoutGrid(layout: Layout, layoutType: LayoutType, rows: number, cols: number, gap: number, items: ((layout: Layout) => void)[]) {
    const x = layout.getX(0);
    const y = layout.getY(0);
    const w = layout.getWidth(1);
    const h = layout.getHeight(1);

    const cell_w = (w - gap * (cols - 1)) / cols;
    const cell_h = (h - gap * (rows - 1)) / rows;
    items.forEach((item, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const cell_x = x + col * (cell_w + gap);
        const cell_y = y + row * (cell_h + gap);
        const grid_layout = makeLayout(layoutType, cell_x, cell_y, cell_x + cell_w, cell_y + cell_h);
        item(grid_layout);
    });
}

function layoutRow(layout: Layout, layoutType: LayoutType, gap: number, items: ((layout: Layout) => void)[]) {
    const cols = items.length;
    const rows = 1;
    layoutGrid(layout, layoutType, rows, cols, gap, items);
}

function layoutCol(layout: Layout, layoutType: LayoutType, gap: number, items: ((layout: Layout) => void)[]) {
    const cols = 1;
    const rows = items.length;
    layoutGrid(layout, layoutType, rows, cols, gap, items);
}

function drawBorder(ctx: CanvasRenderingContext2D, layout: Layout) {
    const x = layout.start_x - SCALE / 2;
    const y = layout.start_y - SCALE / 2;
    const w = layout.end_x - layout.start_x + SCALE;
    const h = layout.end_y - layout.start_y + SCALE;

    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.lineWidth = SCALE;
    ctx.strokeStyle = "white";
    // ctx.fillStyle = "#104"
    // ctx.fill();
    ctx.stroke();
}

export default createSketch<Props>((engine, ui, props) => {
    const { REALTIME, ANIMATION, VIDEO } = props;

    const FRAMES = GLOBAL_FRAMES;
    const FPS = GLOBAL_FPS;

    const frame_par = createAnimationFrameParameter(FRAMES * LOOPS, FPS);

    if (REALTIME) {
        const canvas = engine.draw(WIDTH, HEIGHT, (ctx, props) => {
            const { width, height } = props;

            // clear screen
            ctx.fillStyle = createColor(0);
            ctx.fillRect(0, 0, width, height);

            const index = frame_par.get();
            const t = mod(index / FRAMES);

            const DIMS = Math.ceil(Math.random() * 32)
            const COUNT = DIMS ** 2

            const GAP = Math.random() * 40 * SCALE * 5 / DIMS;
            const PAD = GAP / 2;
            const LAYOUT = makeLayout("fill", PAD, PAD, WIDTH - PAD, HEIGHT - PAD);
            const TOTAL_GLYPHS = 2 ** 12;



            const nums = n_arr(COUNT, (_, index) =>
                // index
                Math.floor(Math.random() * TOTAL_GLYPHS)
            );
            const GLYPHS = nums.map(num => (num >>> 0).toString(2).padStart(8, '0'));

            scene(ctx, t, LAYOUT, GLYPHS, GAP);
        })
        ui.mountCanvas(canvas);
    }

    // if (ANIMATION) {
    //     const animation = engine.animate(WIDTH, HEIGHT, FRAMES * LOOPS, (ctx, props) => {
    //         const { index } = props;
    //         const t = mod(index / FRAMES);
    //         scene(ctx, t, LAYOUT);
    //     })
    //     ui.mountCanvasAnimation(animation, frame_par);
    // }

    // if (VIDEO) {
    //     const video = engine.video(FPS, WIDTH, HEIGHT, FRAMES * LOOPS, (ctx, props) => {
    //         const { index } = props;
    //         const t = mod(index / FRAMES);
    //         scene(ctx, t, LAYOUT);
    //     })
    //     ui.mountVideo(video);
    // }
});


function scene(ctx: CanvasRenderingContext2D, t: number, layout: Layout, glyps: string[], gap: number) {

    const dims = Math.ceil(Math.sqrt(glyps.length))

    layoutGrid(layout, "fit", dims, dims, 0,
        glyps.map(glyph => (layout) => drawGlyph(ctx, layout, glyph, gap))
    )
}

function drawGlyph(ctx: CanvasRenderingContext2D, layout: Layout, glyph: string, gap: number) {


    const draw = () => {
        for (let i = 0; i < 6; i++) {
            if (glyph.at(-i - 1) !== "1") continue;

            const x = i % 2 + 0.5;
            const y = Math.floor(i / 2) + 0.5;

            const x1 = x / 3;
            const y1 = y / 3;
            const x2 = (x + 1) / 3;
            const y2 = y / 3;

            ctx.beginPath();
            ctx.moveTo(layout.getX(x1), layout.getY(y1));
            ctx.lineTo(layout.getX(x2), layout.getY(y2));
            ctx.stroke();
        }

        for (let i = 0; i < 6; i++) {
            if (glyph.at(-i - 6 - 1) !== "1") continue;

            const x = Math.floor(i / 2) + 0.5;
            const y = i % 2 + 0.5;

            const x1 = x / 3;
            const y1 = y / 3;
            const x2 = x / 3;
            const y2 = (y + 1) / 3;

            ctx.beginPath();
            ctx.moveTo(layout.getX(x1), layout.getY(y1));
            ctx.lineTo(layout.getX(x2), layout.getY(y2));
            ctx.stroke();
        }
    }
    ctx.lineCap = "square";

    ctx.strokeStyle = "white";
    ctx.lineWidth = layout.getSize(1 / 3) - gap;
    draw();

    // ctx.strokeStyle = "red";
    // ctx.lineWidth = SCALE * 2;
    // draw();

    // drawBorder(ctx, layout);
}