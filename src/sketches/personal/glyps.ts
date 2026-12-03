
import { createAnimationFrameParameter, createAnimationLoop, createParameter, createSketch } from "../../rendr/rendr";
import { cosn, createColor, inv_cosn, keyDown, LayoutType, lerp, mod, n_arr } from "../../rendr/utils";
import "../../libs/seedrandom.js";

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

function layoutGrid(layout: Layout, layoutType: LayoutType, rows: number, cols: number, gap: number, items: ((layout: Layout) => void)[], loop = false) {
    const x = layout.getX(0);
    const y = layout.getY(0);
    const w = layout.getWidth(1);
    const h = layout.getHeight(1);

    const cell_w = (w - gap * (cols - 1)) / cols;
    const cell_h = (h - gap * (rows - 1)) / rows;

    const count = loop ? rows * cols : items.length;
    for (let i = 0; i < count; i++) {
        const item = items[i % items.length];

        const col = i % cols;
        const row = Math.floor(i / cols);

        // const col = Math.floor(i / rows);
        // const row = i % rows;

        const cell_x = x + col * (cell_w + gap);
        const cell_y = y + row * (cell_h + gap);
        const grid_layout = makeLayout(layoutType, cell_x, cell_y, cell_x + cell_w, cell_y + cell_h);
        item(grid_layout);
    };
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



const GLOBAL_FRAMES = 30 * 5;
const GLOBAL_FPS = 30;

const SCALE = 1;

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
// const WIDTH = window.outerWidth * SCALE;
// const HEIGHT = window.outerHeight * SCALE;

// ... video ...
const LOOPS = 2;

const COL_1 = "#000";
const COL_2 = "#FFF";

type Props = {
    REALTIME?: boolean;
    ANIMATION?: boolean;
    VIDEO?: boolean;
}

type Layout = ReturnType<typeof makeLayout>;

export default createSketch<Props>((engine, ui, props) => {
    const { REALTIME, ANIMATION, VIDEO } = props;

    const FRAMES = GLOBAL_FRAMES;
    const FPS = GLOBAL_FPS;

    // const frame_par = createAnimationFrameParameter(FRAMES * LOOPS, FPS);
    const TIME = new Date().getTime();

    const frame_par = createParameter(0);
    createAnimationLoop(() => frame_par.set(frame => frame + 1));

    const click_par = createParameter(0);
    keyDown("Control", () => click_par.set(v => v + 1));

    const randomizeParameters = (t: number) => {
        const rate = 1;
        const seed = Math.floor(t * rate);

        Math.seedrandom(seed);

        const lt = mod(t * rate);

        const loop = Math.random() < 0.5;

        // const dims = 16;
        const dims = Math.ceil(lerp(Math.pow(Math.random(), 2), 2, 32))

        // const count = dims ** 2
        const count = Math.max(1, dims ** 2 * lerp(inv_cosn(t / (10 * Math.PI * Math.pow(Math.random(), 2))) * Math.random(), 0, 2));
        // const count = lerp(Math.random(), 2, dims ** 2);

        const gap = (lerp(Math.pow(lt, Math.random() * 3), lerp(Math.random(), -10, 75), lerp(Math.random(), -10, 75)) * SCALE * 5) / dims;
        // const gap = (lerp(Math.random(), 10, 50) * SCALE * 5) / dims;
        const pad = gap / 2;
        const total_glyps = 2 ** 12;

        const gap_rate = count > 16
            ? Math.random() / 2
            : 0

        const nums = n_arr(count, (index) =>
            // index
            Math.floor(Math.random() * total_glyps) * (Math.random() < gap_rate ? 0 : 1)
        );

        const layout = makeLayout("stretch", pad, pad, WIDTH - pad, HEIGHT - pad);
        const glyphs = nums.map(num => (num >>> 0).toString(2).padStart(8, '0'));

        return { layout, glyphs, gap, dims, loop };
    }

    if (REALTIME) {
        const canvas = engine.draw(WIDTH, HEIGHT, (ctx, props) => {
            const { width, height } = props;

            const index = 0
                + frame_par.get()
                + click_par.get() * FRAMES;

            const t = index / FRAMES; //mod(index / FRAMES);

            const { layout, glyphs, gap, dims, loop } = randomizeParameters(t);
            scene(ctx, t, layout, glyphs, gap, dims, loop);
        })
        ui.mountCanvas(canvas);
        canvas.onclick = () => click_par.set(v => v + 1);
    }

    // if (ANIMATION) {
    //     const animation = engine.animate(WIDTH, HEIGHT, FRAMES * LOOPS, (ctx, props) => {
    //         const { index } = props;
    //         const t = mod(index / FRAMES);

    //         // const { layout, glyphs, gap } = randomizeParameters();
    //         // scene(ctx, t, layout, glyphs, gap);
    //     })
    //     ui.mountCanvasAnimation(animation, frame_par);
    // }

    if (VIDEO) {
        const video = engine.video(FPS, WIDTH, HEIGHT, FRAMES * LOOPS, (ctx, props) => {
            const { index } = props;
            const t = mod(index / FRAMES);

            const { layout, glyphs, gap, dims, loop } = randomizeParameters(t);
            scene(ctx, t, layout, glyphs, gap, dims, loop);
        })
        ui.mountVideo(video);
    }
});


function scene(ctx: CanvasRenderingContext2D, t: number, layout: Layout, glyphs: string[], gap: number, dims: number, loop: boolean) {
    ctx.fillStyle = COL_1;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // const rat = WIDTH / HEIGHT;
    // const rat = 1 / 1.5;
    const rat = 1.5;
    // const rat = 1 / (1 + 1 / 3);
    // const rat = (1 + 1 / 3);

    layoutGrid(layout, "fill", Math.round(dims / rat), Math.round(dims * rat), 0,
        glyphs.map(glyph => (layout) => drawGlyph(ctx, layout, glyph, gap)),
        loop
    )
}

function drawGlyph(ctx: CanvasRenderingContext2D, layout: Layout, glyph: string, gap: number) {

    const draw = () => {
        ctx.beginPath();

        for (let i = 0; i < 6; i++) {
            if (glyph.at(-i - 1) !== "1") continue;

            const x = i % 2 + 0.5;
            const y = Math.floor(i / 2) + 0.5;

            const x1 = x / 3;
            const y1 = y / 3;
            const x2 = (x + 1) / 3;
            const y2 = y / 3;

            ctx.moveTo(layout.getX(x1), layout.getY(y1));
            ctx.lineTo(layout.getX(x2), layout.getY(y2));
        }

        for (let i = 0; i < 6; i++) {
            if (glyph.at(-i - 6 - 1) !== "1") continue;

            const x = Math.floor(i / 2) + 0.5;
            const y = i % 2 + 0.5;

            const x1 = x / 3;
            const y1 = y / 3;
            const x2 = x / 3;
            const y2 = (y + 1) / 3;

            ctx.moveTo(layout.getX(x1), layout.getY(y1));
            ctx.lineTo(layout.getX(x2), layout.getY(y2));
        }

        ctx.lineCap = "square";
        ctx.stroke();
    }

    ctx.lineWidth = layout.getSize(1 / 3) - gap;
    ctx.strokeStyle = COL_2;
    draw();

    // ctx.strokeStyle = COL_1;
    // ctx.lineWidth -= gap;
    // draw();

    // drawBorder(ctx, layout);
}