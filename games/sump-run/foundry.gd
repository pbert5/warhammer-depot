extends Node2D
## Static foreground foundry art for Sump Run.
##
## The game controller supplies Vector3i(x, top_y, width) ledges.  Keeping
## this renderer independent of collision objects means the same platform map
## can be inspected, replayed, or re-skinned without touching physics.

const INK := Color("#0a111b")
const ABYSS := Color("#101d29")
const IRON := Color("#263946")
const IRON_LIGHT := Color("#405b65")
const STEEL := Color("#58767a")
const EDGE := Color("#d7b66a")
const EDGE_HI := Color("#f6d994")
const RUST := Color("#8b4737")
const RUST_DARK := Color("#512c2d")
const AMBER := Color("#f28b43")
const CYAN := Color("#41d5d0")
const CABLE := Color("#182a34")

var _ledges: Array = []

func build(ledges: Array) -> void:
	_ledges = ledges.duplicate()
	queue_redraw()

func _draw() -> void:
	for index in _ledges.size():
		var ledge: Vector3i = _ledges[index]
		_draw_ledge(ledge, index)

func _draw_ledge(ledge: Vector3i, index: int) -> void:
	var left := float(ledge.x)
	var top := float(ledge.y)
	var width := float(ledge.z)
	var right := left + width
	var heavy := index % 3 == 0

	# The heavy ink silhouette makes the playable top legible against the fog.
	draw_rect(Rect2(left - 2.0, top - 2.0, width + 4.0, 7.0), INK)
	draw_rect(Rect2(left, top, width, 4.0), IRON)
	draw_rect(Rect2(left + 2.0, top, width - 4.0, 1.0), EDGE_HI)
	draw_rect(Rect2(left + 2.0, top + 1.0, width - 4.0, 2.0), EDGE)
	draw_line(Vector2(left, top + 4.0), Vector2(right, top + 4.0), INK, 1.0)

	# Narrow lower beam and repeating riveted truss work.
	var beam_y := top + 15.0
	draw_rect(Rect2(left + 5.0, beam_y, width - 10.0, 4.0), INK)
	draw_rect(Rect2(left + 7.0, beam_y + 1.0, width - 14.0, 2.0), STEEL)
	var bay := 0
	while bay * 24 < int(width - 8.0):
		var bx := left + 7.0 + bay * 24.0
		draw_line(Vector2(bx, top + 5.0), Vector2(minf(bx + 19.0, right - 7.0), beam_y), RUST, 1.0)
		draw_line(Vector2(minf(bx + 19.0, right - 7.0), top + 5.0), Vector2(bx, beam_y), RUST_DARK, 1.0)
		draw_rect(Rect2(bx - 1.0, beam_y - 1.0, 3.0, 3.0), INK)
		draw_rect(Rect2(bx, beam_y - 1.0, 1.0, 1.0), EDGE)
		bay += 1

	# Caution stripes and small lamps add a readable industrial rhythm. Keep
	# the starting platform clear around the runner at x=75.
	if width > 52.0 and not (index == 0):
		var stripe_x := left + width * 0.68
		for stripe in 3:
			var sx := stripe_x + stripe * 6.0
			draw_line(Vector2(sx, top + 1.0), Vector2(sx + 4.0, top + 3.0), INK, 2.0)
	if width > 42.0:
		var lamp_x := left + width - 13.0
		draw_rect(Rect2(lamp_x - 2.0, top + 6.0, 5.0, 4.0), INK)
		draw_rect(Rect2(lamp_x - 1.0, top + 7.0, 3.0, 2.0), CYAN if index % 2 == 0 else AMBER)

	# Load-bearing structures disappear into the sump. Smaller ledges hang from
	# chains and remain visually distinct from collision tops.
	if heavy:
		_draw_pillar(left + 11.0, top + 18.0, false)
		_draw_pillar(right - 15.0, top + 18.0, true)
	else:
		var chain_x := left + width * 0.5
		draw_line(Vector2(chain_x, top - 1.0), Vector2(chain_x - 3.0, top - 18.0), CABLE, 2.0)
		draw_line(Vector2(chain_x + 3.0, top - 1.0), Vector2(chain_x + 5.0, top - 18.0), CABLE, 2.0)
		draw_rect(Rect2(chain_x - 5.0, top - 20.0, 12.0, 3.0), INK)
		draw_rect(Rect2(chain_x - 3.0, top - 19.0, 8.0, 1.0), RUST)

	# Sign on the first platform is intentionally behind and well beyond the
	# runner, so it teaches direction without crowding the opening jump.
	if index == 0:
		_draw_sector_sign(left + minf(width - 39.0, 153.0 - left), top)

func _draw_pillar(x: float, y: float, offset: bool) -> void:
	var lean := 2.0 if offset else 0.0
	draw_rect(Rect2(x - 5.0, y, 10.0, 360.0 - y), INK)
	draw_rect(Rect2(x - 2.0 + lean, y + 3.0, 5.0, 360.0 - y), IRON)
	draw_line(Vector2(x - 3.0, y + 12.0), Vector2(x + 3.0 + lean, 360.0), RUST_DARK, 2.0)
	draw_line(Vector2(x + 3.0, y + 12.0), Vector2(x - 3.0 + lean, 360.0), IRON_LIGHT, 1.0)
	for rib in range(int(y + 20.0), 350, 28):
		draw_rect(Rect2(x - 7.0, rib, 14.0, 3.0), INK)
		draw_rect(Rect2(x - 4.0, rib + 1.0, 8.0, 1.0), STEEL)

func _draw_sector_sign(x: float, top: float) -> void:
	draw_rect(Rect2(x - 2.0, top - 20.0, 28.0, 17.0), INK)
	draw_rect(Rect2(x, top - 18.0, 24.0, 13.0), RUST_DARK)
	draw_rect(Rect2(x + 2.0, top - 16.0, 2.0, 9.0), EDGE)
	# Pixel glyph "01" and a directional arrow, built from blocks so this
	# remains crisp at every viewport scale and does not depend on fonts.
	for pixel in [Vector2(7, -16), Vector2(8, -16), Vector2(7, -12), Vector2(8, -12), Vector2(6, -14), Vector2(9, -14), Vector2(14, -16), Vector2(14, -12), Vector2(15, -16), Vector2(15, -12), Vector2(16, -16), Vector2(16, -12)]:
		draw_rect(Rect2(x + pixel.x, top + pixel.y, 2.0, 2.0), EDGE_HI)
	draw_rect(Rect2(x + 19.0, top - 6.0, 9.0, 2.0), AMBER)
	draw_colored_polygon(PackedVector2Array([Vector2(x + 26.0, top - 8.0), Vector2(x + 30.0, top - 5.0), Vector2(x + 26.0, top - 2.0)]), AMBER)
	draw_line(Vector2(x + 5.0, top - 1.0), Vector2(x + 5.0, top + 4.0), CABLE, 1.0)
	draw_line(Vector2(x + 21.0, top - 1.0), Vector2(x + 21.0, top + 5.0), CABLE, 1.0)
