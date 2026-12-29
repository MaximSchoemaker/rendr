import { createCanvas, createSketch } from "../../rendr/rendr";
import { cos, lerp, sin } from "../../rendr/utils";
import "../../libs/seedrandom.js";

const SCALE = 1;

const WIDTH = 1080 * SCALE;
const HEIGHT = 1920 * SCALE;
const GRID_SIZE = 64 * SCALE;

export default createSketch((sketch, ui, setting) => {

    const scratch = createCanvas(WIDTH, HEIGHT);
    // ui.mountCanvas(scratch);

    const canvases = sketch.sequence(WIDTH, HEIGHT, [
        (ctx, { width, height }) => {
            ctx.rect(0, 0, width, height);
            ctx.fillStyle = "black";
            ctx.fill();
        },
        (ctx) => drawGrid(ctx, { size: GRID_SIZE, color: "white" }),
        (ctx) => smudges(ctx, scratch, { count: 50, radius: GRID_SIZE * 12 }),
        (ctx) => drawGrid(ctx, { size: GRID_SIZE, color: "red" }),
        (ctx) => smudges(ctx, scratch, { count: 100, seed: 2, radius: GRID_SIZE * 2 }),
        (ctx) => drawGrid(ctx, { size: GRID_SIZE / 4, color: "purple" }),
        (ctx) => smudges(ctx, scratch, { count: 250, seed: 3, radius: GRID_SIZE * 10 }),
        (ctx) => drawGrid(ctx, { size: GRID_SIZE * 5, color: "rgba(0,0,255,0.5)" }),
        (ctx) => smudges(ctx, scratch, { count: 5, seed: 2, radius: GRID_SIZE * 50 }),
        // (ctx, { width, height }) => {
        //     scratch.getContext("2d")?.drawImage(ctx.canvas, 0, 0);

        //     ctx.rect(0, 0, width, height);
        //     ctx.fillStyle = "black";
        //     ctx.fill();

        //     // drawGrid(ctx, { size: GRID_SIZE / 1, color: "rgba(50,0,200)" })
        //     let PAD = 75;
        //     ctx.drawImage(scratch, PAD, PAD, width - PAD * 2, height - PAD * 2);

        //     smudges(ctx, scratch, {
        //         count: 5, seed: 2, radius: GRID_SIZE * 50,
        //         sx: PAD, sy: PAD,
        //         width: width - PAD * 2, height: height - PAD * 2,
        //     })

        //     // ctx.drawImage(scratch, PAD, PAD, width - PAD * 2, height - PAD * 2);
        // },
    ]);
    // for (const canvas of canvases) ui.mountCanvas(canvas);
    ui.mountCanvas(canvases[canvases.length - 1]);
});

function smudges(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, {
    seed = 0,
    count = 1, radius = 1,
    sx = 0, sy = 0,
    width = WIDTH, height = HEIGHT,
}) {
    Math.seedrandom(seed);
    for (let i = 0; i < count; i++) {
        const r = radius * Math.random();
        const f = Math.random();

        const x = lerp(Math.random(), sx, width);
        const y = lerp(Math.random(), sy, height);
        const offset_x = cos(f) * r;
        const offset_y = sin(f) * r;

        smudge(ctx, canvas, {
            count: SCALE * 5000 * Math.random(),
            start_size: GRID_SIZE * 10 * Math.random(),
            target_size: GRID_SIZE * 2 * Math.random(),

            start_x: x, start_y: y,
            target_x: x + offset_x, target_y: y + offset_y,
        });
    }
}

function smudge(
    ctx: CanvasRenderingContext2D, scratch: HTMLCanvasElement,
    {
        count = 1,
        start_x = 0, start_y = 0, start_size = 1,
        target_x = 1, target_y = 1, target_size = 1
    }
) {
    scratch.getContext("2d")?.drawImage(ctx.canvas, 0, 0);

    for (let i = 0; i < count; i++) {
        const f = i / count;
        const size = lerp(f, start_size, target_size);
        const x = lerp(f, start_x, target_x) - size / 2;
        const y = lerp(f, start_y, target_y) - size / 2;
        ctx.drawImage(scratch,
            start_x - size / 2, start_y - size / 2, size, size,
            x, y, size, size
        );
    }
}

function drawGrid(ctx: CanvasRenderingContext2D, {
    size = 1,
    width = WIDTH, height = HEIGHT,
    color = "black",
}) {
    for (let x = 0; x < width; x += size) {
        ctx.beginPath();
        for (let y = 0; y < height; y += size) {
            if ((y / size + x / size) % 2 == 0) continue;
            ctx.rect(x, y, size, size);
        }
        ctx.fillStyle = color
        ctx.fill();
    }
}
