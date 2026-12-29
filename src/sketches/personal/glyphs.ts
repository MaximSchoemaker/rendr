
import { createAnimationFrameParameter, createAnimationLoop, createParameter, createSketch } from "../../rendr/rendr";
import { cosn, createColor, createMouseParameter, inv_cosn, keyDown, LayoutType, lerp, mod, n_arr } from "../../rendr/utils";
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

    const grid_length = rows * cols;
    const count = loop
        ? grid_length
        : Math.min(items.length, grid_length);

    for (let i = 0; i < count; i++) {
        const item = items[i % items.length];

        const col = i % cols;
        const row = Math.floor(i / cols);

        // const col = Math.floor(i / rows);
        // const row = i % rows;

        const cell_x = x + col * (cell_w + gap);
        const cell_y = y + row * (cell_h + gap);
        const grid_layout = makeLayout(layoutType, cell_x, cell_y, cell_x + cell_w, cell_y + cell_h);
        item?.(grid_layout);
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
const GLOBAL_FPS = 60;

const SCALE = 1;

// ... square ...
// const WIDTH = 1080 * SCALE;
// const HEIGHT = 1080 * SCALE;

// ... portraid ...
const WIDTH = 1080 * SCALE;
const HEIGHT = 1920 * SCALE;

// ... landscape ...
// const WIDTH = 1920 * SCALE;
// const HEIGHT = 1080 * SCALE;

// ... fit screen ...
// const WIDTH = window.outerWidth * SCALE;
// const HEIGHT = window.outerHeight * SCALE;

// ... video ...
const LOOPS = 13;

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

    const TOTAL_GLYPS = 2 ** NODES.length;

    // const frame_par = createAnimationFrameParameter(FRAMES * LOOPS, FPS);

    const update_par = createParameter(0);
    createAnimationLoop(() => update_par.set(frame => frame + 1));

    const click_par = createParameter(0);
    keyDown("Control", () => click_par.set(v => v + 1));

    const mouse_par = createMouseParameter();
    const mouse_x = () => mouse_par.get().x / window.innerWidth;
    const mouse_y = () => mouse_par.get().y / window.innerHeight;

    const animationParameters = (t: number) => {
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

        const gap_rate = count > 16
            ? Math.random() / 2
            : 0

        const nums = n_arr(count, (index) =>
            // index
            Math.floor(Math.random() * TOTAL_GLYPS) * (Math.random() < gap_rate ? 0 : 1)
        );

        const layout = makeLayout("stretch", pad, pad, WIDTH - pad, HEIGHT - pad);
        const glyphs = nums.map(num => (num >>> 0).toString(2).padStart(8, '0'));

        return { layout, glyphs, gap, dims, loop };
    }

    const symmetryParameters = (t: number) => {
        const seed = 0;
        Math.seedrandom(seed);

        const loop = false;
        // const dims = 16;
        const count = TOTAL_GLYPS
        const gap = 2 / 5
        const pad = gap / 2;

        const nums = n_arr(count, (index) =>
            index
            // Math.floor(Math.random() * TOTAL_GLYPS)
        );


        const glyphs = nums.map(num => (num >>> 0).toString(2))
            .map(glyph => ({ glyph, ...getSymmetry(glyph), count: getNodesCount(glyph) }))

            .filter(({ symmetries }) => symmetries === 5)
            // .filter(({ asymmetries }) => asymmetries === 0)
            // .filter(({ count }) => count == 5)

            // .filter(({ symmetries, asymmetries }) => true
            //     && symmetries == Math.floor(mouse_x() * 13)
            //     && asymmetries == Math.floor(mouse_y() * 10)
            // )

            .toSorted((a, b) => b.symmetries - a.symmetries)
            .toSorted((a, b) => a.count - b.count)
            // .toSorted((a, b) => a.asymmetries - b.asymmetries)

            .map(({ glyph }) => glyph)


        const dims = Math.ceil(Math.sqrt(Math.min(256, glyphs.length)) + 1)
        const layout = makeLayout("stretch", pad, pad, WIDTH - pad, HEIGHT - pad);

        const render_glyps = glyphs
            .slice(Math.floor(mouse_x() * glyphs.length))

        return { layout, glyphs: render_glyps, gap, dims, loop };
    }

    // const getParameters = animationParameters;
    const getParameters = symmetryParameters;

    if (REALTIME) {
        const canvas = engine.draw(WIDTH, HEIGHT, (ctx, props) => {
            const { width, height } = props;

            const index = 0
                // + update_par.get()
                + click_par.get() * FRAMES;

            const t = index / FRAMES; //mod(index / FRAMES);

            const { layout, glyphs, gap, dims, loop } = getParameters(t);
            scene(ctx, t, layout, glyphs, gap, dims, loop);
        })
        ui.mountCanvas(canvas);
        canvas.onclick = () => click_par.set(v => v + 1);
    }

    // if (ANIMATION) {
    //     const animation = engine.animate(WIDTH, HEIGHT, FRAMES * LOOPS, (ctx, props) => {
    //         const { index } = props;
    //         const t = mod(index / FRAMES);

    //         const { layout, glyphs, gap, dims, loop } = getParameters(t);
    //         scene(ctx, t, layout, glyphs, gap, dims, loop);
    //     })
    //     ui.mountCanvasAnimation(animation, frame_par);
    // }

    if (VIDEO) {
        const video = engine.video(FPS, WIDTH, HEIGHT, FRAMES * LOOPS, (ctx, props) => {
            const { index } = props;
            const t = (index / FRAMES);

            const { layout, glyphs, gap, dims, loop } = getParameters(t);
            scene(ctx, t, layout, glyphs, gap, dims, loop);
        })
        ui.mountVideo(video);
    }
});


type GlyphNode = { id: number, x1: number, y1: number, x2: number, y2: number, syms: number[] };

// `syms` reference other nodes by `id`, so nodes can be commented out / reordered freely.
// A glyph's bit i still maps to NODES[i].
const NODES: GlyphNode[] = [

    // { id: 0, x1: 0, y1: 0, x2: 1, y2: 0, syms: [4, 1, 10, 5, 7] },
    // { id: 1, x1: 1, y1: 0, x2: 2, y2: 0, syms: [5, 0, 11, 4, 6] },

    // { id: 2, x1: 0, y1: 1, x2: 1, y2: 1, syms: [2, 3, 8, 3, 9] },
    // { id: 3, x1: 1, y1: 1, x2: 2, y2: 1, syms: [3, 2, 9, 2, 8] },

    // { id: 4, x1: 0, y1: 2, x2: 1, y2: 2, syms: [0, 5, 6, 1, 11] },
    // { id: 5, x1: 1, y1: 2, x2: 2, y2: 2, syms: [1, 4, 7, 0, 10] },


    // { id: 6, x1: 0, y1: 0, x2: 0, y2: 1, syms: [7, 10, 1, 11, 4] },
    // { id: 7, x1: 0, y1: 1, x2: 0, y2: 2, syms: [6, 11, 0, 10, 5] },

    // { id: 8, x1: 1, y1: 0, x2: 1, y2: 1, syms: [9, 8, 3, 9, 2] },
    // { id: 9, x1: 1, y1: 1, x2: 1, y2: 2, syms: [8, 9, 2, 8, 3] },

    // { id: 10, x1: 2, y1: 0, x2: 2, y2: 1, syms: [11, 6, 5, 7, 0] },
    // { id: 11, x1: 2, y1: 1, x2: 2, y2: 2, syms: [10, 7, 4, 6, 1] },

    { id: 12, x1: 0, y1: 0, x2: 1, y2: 1, syms: [15, 13, 13, 14, 15] },
    { id: 13, x1: 2, y1: 0, x2: 1, y2: 1, syms: [14, 12, 14, 15, 12] },
    { id: 14, x1: 2, y1: 2, x2: 1, y2: 1, syms: [13, 15, 15, 12, 13] },
    { id: 15, x1: 0, y1: 2, x2: 1, y2: 1, syms: [12, 14, 12, 13, 14] },

    { id: 16, x1: 1, y1: 0, x2: 0, y2: 1, syms: [19, 17, 17, 18, 19] },
    { id: 17, x1: 1, y1: 0, x2: 2, y2: 1, syms: [18, 16, 18, 19, 16] },
    { id: 18, x1: 2, y1: 1, x2: 1, y2: 2, syms: [17, 19, 19, 16, 17] },
    { id: 19, x1: 1, y1: 2, x2: 0, y2: 1, syms: [16, 18, 16, 17, 18] },

]

function getNodesCount(glyph: string) {
    const isNodeOn = (index: number) => glyph.at(-index - 1) === "1"
    let count = 0;
    for (let i = 0; i < NODES.length; i++) {
        if (isNodeOn(i)) count++;
    }
    return count;
}

function getSymmetry(glyph: string) {
    const onIds = new Set(NODES.filter((_, i) => glyph.at(-i - 1) === "1")
        .map(node => node.id));

    let symmetries = 0;
    let asymmetries = 0;

    for (const node of NODES) {
        if (!onIds.has(node.id)) continue;

        if (node.syms.some(id => onIds.has(id))) symmetries++;
        else asymmetries++;
    }

    return { symmetries, asymmetries };
}

function scene(ctx: CanvasRenderingContext2D, t: number, layout: Layout, glyphs: string[], gap: number, dims: number, loop: boolean) {
    ctx.fillStyle = COL_1;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // const rat = WIDTH / HEIGHT;

    // const rat = 1 / 1.5;
    // // const rat = 1.5;

    // const rat = 1 / (1 + 2 / 3);
    // const rat = 1 + 2 / 3;

    const rat = 1 / (1 + 1 / 3);
    // const rat = (1 + 1 / 3);

    layoutGrid(layout, "fit", Math.round(dims / rat), Math.round(dims * rat), 0,
        glyphs.map(glyph => (layout) => drawGlyph(ctx, layout, glyph, gap)),
        loop
    )
}

function drawGlyph(ctx: CanvasRenderingContext2D, layout: Layout, glyph: string, gap: number) {

    const draw = () => {
        ctx.beginPath();

        const getX = (x: number) => layout.getX((x + 0.5) / 3);
        const getY = (y: number) => layout.getY((y + 0.5) / 3);

        for (let i = 0; i < NODES.length; i++) {
            if (glyph.at(-i - 1) !== "1") continue;

            const { x1, y1, x2, y2 } = NODES[i];

            ctx.moveTo(getX(x1), getY(y1));
            ctx.lineTo(getX(x2), getY(y2));

            ctx.lineCap = "square"
            ctx.lineCap = "round"
            // ctx.lineCap = i <= 11 ? "square" : "round";
        }

        ctx.stroke();
    }


    // ctx.lineWidth = layout.getSize(1 / 3) - gap;
    ctx.lineWidth = layout.getSize((1 - gap) / 3);

    ctx.strokeStyle = COL_2;
    draw();

    // ctx.strokeStyle = COL_1;
    // ctx.lineWidth -= gap;
    // draw();

    drawBorder(ctx, layout);
}