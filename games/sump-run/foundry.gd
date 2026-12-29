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
	draw_rect(Rect2(left+4, top+5, width-8, 11), Color("#081423bb"))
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
	if width > 52.0 and index != 0:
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
		# Slack power leads hang below the walking surface.
		var cable := PackedVector2Array()
		for i in range(17):
			cable.append(Vector2(left+12+(width-24)*i/16, top+19+roundf(sin(PI*i/16)*(12+index%4*4))))
		draw_polyline(cable, INK, 3)
		draw_polyline(cable, RUST_DARK, 1)
		for x in [left+10, right-15]:
			draw_rect(Rect2(x,top+15,6,8), INK)
			draw_rect(Rect2(x+1,top+17,4,3), RUST)
	if index == 0:
		_sign(145, top)
	if index % 3 == 0:
		# Steel panels, bolted pipe and hazard paint on the deeper girders.
		draw_rect(Rect2(left+2, top+5, width-4, 17), INK)
		for x in range(int(left)+4, int(right)-25, 26):
			draw_rect(Rect2(x, top+6, 25, 13), IRON)
			draw_rect(Rect2(x, top+6, 25, 1), STEEL)
			draw_rect(Rect2(x+2, top+8, 2, 2), STEEL)
			draw_rect(Rect2(x+21, top+8, 2, 2), STEEL)
			draw_rect(Rect2(x+5, top+9, 15, 7), ABYSS)
			draw_rect(Rect2(x+6, top+10, 13, 4), CABLE)
		draw_rect(Rect2(left+6, top+20, width-12, 5), INK)
		draw_rect(Rect2(left+7, top+21, width-14, 2), RUST)
		for i in 4:
			var x := right - 45 + i * 9
			draw_line(Vector2(x,top+17),Vector2(x+6,top+7),EDGE,4)
		for x in [left+11, right-15]:
			draw_rect(Rect2(x-5,top+18,11,9),INK)
			draw_rect(Rect2(x-3,top+19,7,6),IRON_LIGHT)
			draw_rect(Rect2(x-2,top+20,5,2),AMBER)

func _draw_pillar(x: float, y: float, angled: bool) -> void:
	var dx := -32 if angled else 32
	draw_line(Vector2(x,y+33), Vector2(x+dx,y), INK, 8)
	draw_line(Vector2(x,y+33), Vector2(x+dx,y), IRON, 3)
	draw_rect(Rect2(x-8,y,16,360-y), INK)
	draw_rect(Rect2(x-5,y,10,360-y), IRON)
	draw_rect(Rect2(x-4,y,2,360-y), IRON_LIGHT)
	draw_rect(Rect2(x+2,y,2,360-y), RUST_DARK)
	for rib in range(int(y+20), 350, 28):
		draw_rect(Rect2(x-10,rib,20,5), INK)
		draw_rect(Rect2(x-8,rib+1,16,1), STEEL)

func _sign(x: int, top: float) -> void:
	draw_rect(Rect2(x+12, top-22, 6, 22), INK)
	draw_rect(Rect2(x+14, top-22, 2, 22), STEEL)
	draw_rect(Rect2(x-2, top-34, 35, 23), INK)
	draw_rect(Rect2(x, top-32, 31, 19), RUST)
	draw_rect(Rect2(x+1, top-31, 29, 17), ABYSS)
	for i in 2:
		for j in range(-5,6):
			draw_rect(Rect2(x+6+10*i+5-absi(j), top-23+j, 5, 2), Color("#ffbc46"))
