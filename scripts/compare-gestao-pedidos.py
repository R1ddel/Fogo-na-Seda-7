from PIL import Image, ImageDraw

ref_p = r"C:\Users\iagot\AppData\Local\Cursor\AgentStores\cursor_agent_stores\bc-cbb480fb-9cfc-4ddc-8af8-93cfb7981fc9\files\media\gestao-ui\pedidos-ref.jpg"
aft_p = r"C:\Users\iagot\AppData\Local\Cursor\AgentStores\cursor_agent_stores\bc-cbb480fb-9cfc-4ddc-8af8-93cfb7981fc9\files\media\gestao-ui\pedidos-after-1024x576.png"
out_p = r"C:\Users\iagot\AppData\Local\Cursor\AgentStores\cursor_agent_stores\bc-cbb480fb-9cfc-4ddc-8af8-93cfb7981fc9\files\media\gestao-ui\pedidos-compare.png"

ref = Image.open(ref_p).convert("RGB")
aft = Image.open(aft_p).convert("RGB")
W, H = 1024, 576
ref = ref.resize((W, H), Image.Resampling.LANCZOS)
aft = aft.resize((W, H), Image.Resampling.LANCZOS)

diff = Image.new("RGB", (W, H))
rp, ap, dp = ref.load(), aft.load(), diff.load()
acc = 0
for y in range(H):
    for x in range(W):
        r1, g1, b1 = rp[x, y]
        r2, g2, b2 = ap[x, y]
        d = abs(r1 - r2) + abs(g1 - g2) + abs(b1 - b2)
        acc += d
        v = min(255, d)
        dp[x, y] = (v, 0, 0) if v > 40 else (0, 0, 0)

mean = acc / (W * H * 3)
print(f"mean channel abs diff: {mean:.2f}")

canvas = Image.new("RGB", (W * 2, H * 2 + 40), (10, 10, 10))
draw = ImageDraw.Draw(canvas)
draw.text((12, 10), "REF", fill=(232, 185, 35))
draw.text((W + 12, 10), "AFTER", fill=(232, 185, 35))
canvas.paste(ref, (0, 40))
canvas.paste(aft, (W, 40))
canvas.paste(diff, (0, H + 40))
canvas.paste(Image.blend(ref, aft, 0.5), (W, H + 40))
draw.text((12, H + 48), "DIFF", fill=(255, 80, 80))
draw.text((W + 12, H + 48), "BLEND", fill=(180, 180, 180))
canvas.save(out_p)
print("wrote", out_p)
