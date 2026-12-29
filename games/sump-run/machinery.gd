extends Node2D
## The moving layer. All coordinates (including sparks) are in world space.
const Course = preload("res://course.gd")
const INK := Color("#080f1c")
const STEEL := Color("#405263")
const FLARE := Color("#ff7228")
const GOLD := Color("#ffcf36")
const HOT := Color("#fff5aa")
const ARC := Color("#67ffed")
var course: Course
var clock := 0.0
var camera := 0
var span := 640
var sparks: Array[Dictionary] = []

func burst(at: Vector2, color: Color, count: int, speed: float) -> void:
	for i in count:
		var v := Vector2.from_angle(-PI * randf()) * randf_range(speed * 0.45, speed)
		sparks.append({"pos": at, "v": v, "life": randf_range(0.15, 0.42), "color": color})

func animate(dt: float, time: float, scroll: int, width: int) -> void:
	clock = time
	camera = scroll
	span = width
	position.x = -camera
	for i in range(sparks.size() - 1, -1, -1):
		var p := sparks[i]
		p.life -= dt
		p.pos += p.v * dt
		p.v.y += 370 * dt
		if p.life <= 0:
			sparks.remove_at(i)
	queue_redraw()

func _draw() -> void:
	_sump()
	for i in range(1, Course.BEACONS.size()):
		var point: Vector2 = Course.BEACONS[i]
		if _visible(point.x):
			_beacon(point, i <= course.beacon)
	if _visible(Course.EXIT.x):
		_lift(Course.EXIT)
	for i in Course.SCRAP.size():
		var point: Vector2 = Course.SCRAP[i]
		if not course.collected.has(i) and _visible(point.x):
			_nut(point + Vector2(0, roundf(3 * sin(clock * 3 + i))), i)
	for i in Course.GRINDERS.size():
		var point := course.grinder(i)
		if _visible(point.x):
			_saw(point.round())
	for p in sparks:
		draw_rect(Rect2(p.pos.round(), Vector2(2, 2)), p.color)

func _visible(x: float) -> bool:
	return x > camera - 60 and x < camera + span + 60

func _nut(at: Vector2, i: int) -> void:
	draw_circle(at, 13, Color("#ffb51d1a"))
	draw_circle(at, 10, Color("#ffd73f34"))
	draw_set_transform(at)
	var shape := PackedVector2Array([Vector2(-5,-8), Vector2(5,-8), Vector2(9,0), Vector2(5,8), Vector2(-5,8), Vector2(-9,0)])
	draw_colored_polygon(shape, INK)
	draw_set_transform(at, 0, Vector2(0.81, 0.81))
	draw_colored_polygon(shape, FLARE)
	draw_set_transform(at - Vector2(0, 1), 0, Vector2(0.78, 0.7))
	draw_colored_polygon(shape, GOLD)
	draw_set_transform(at)
	draw_rect(Rect2(-4,-6,8,2), HOT)
	draw_rect(Rect2(-3,-3,6,6), INK)
	draw_rect(Rect2(-2,2,4,1), HOT)
	if fmod(clock * 2 + i * 0.56, 3) < 0.5:
		draw_rect(Rect2(3,-6,7,1), Color.WHITE)
		draw_rect(Rect2(6,-9,1,7), Color.WHITE)
	draw_set_transform(Vector2.ZERO)

func _saw(at: Vector2) -> void:
	draw_circle(at, 22, Color("#ff3c2925"))
	for i in 10:
		draw_set_transform(at, clock * 5.7 + i * TAU / 10)
		draw_colored_polygon(PackedVector2Array([Vector2(-7,-10), Vector2(4,-19), Vector2(3,-10)]), Color("#ff5a34"))
		draw_line(Vector2(-5,-11), Vector2(4,-19), Color("#ffe0a4"), 2)
	draw_set_transform(Vector2.ZERO)
	draw_circle(at, 13, INK)
	draw_circle(at, 11, Color("#c83728"))
	draw_circle(at, 8, STEEL)
	draw_circle(at, 6, INK)
	draw_circle(at, 3, FLARE)

func _beacon(at: Vector2, lit: bool) -> void:
	var lamp := ARC if lit else GOLD
	draw_set_transform(at)
	draw_rect(Rect2(-3,-54,6,54), INK)
	draw_rect(Rect2(-1,-49,2,49), STEEL)
	draw_rect(Rect2(-7,-5,14,5), INK)
	draw_circle(Vector2(0,-51), 9, Color(lamp, 0.18))
	draw_rect(Rect2(-2,-54,4,5), lamp)
	var flap := roundf(sin(clock * 5) * 2)
	draw_colored_polygon(PackedVector2Array([Vector2(2,-45), Vector2(26,-45+flap), Vector2(21,-38+flap), Vector2(26,-31+flap), Vector2(2,-31)]), lamp)
	draw_rect(Rect2(7,-39,10,3), INK)
	draw_rect(Rect2(10,-42,4,9), INK)
	draw_set_transform(Vector2.ZERO)

func _lift(at: Vector2) -> void:
	draw_set_transform(at)
	draw_rect(Rect2(-36,-83,72,83), INK)
	draw_rect(Rect2(-31,-76,62,76), STEEL)
	draw_rect(Rect2(-25,-72,50,72), Color("#113044"))
	for side in [-1, 1]:
		draw_rect(Rect2(30 * side - 2,-205,4,122), INK)
		draw_rect(Rect2(27 * side - 1,-66,2,60), ARC)
	for i in 3:
		var y := -26 - 12 * i - fmod(clock * 18, 12)
		draw_line(Vector2(-11,y), Vector2(0,y-8), ARC, 4)
		draw_line(Vector2(0,y-8), Vector2(11,y), ARC, 4)
	draw_rect(Rect2(-13,-81,26,3), GOLD)
	draw_set_transform(Vector2.ZERO)

func _sump() -> void:
	var y := Course.SUMP
	draw_rect(Rect2(camera, y, span, 40), Color("#0e494a"))
	draw_rect(Rect2(camera, y - 6, span, 15), Color("#99ff5424"))
	for x in range(camera - camera % 12 - 12, camera + span + 12, 12):
		var top := y + roundf(sin(x * 0.083 + clock * 3.3) * 1.7)
		draw_rect(Rect2(x,top,12,5), Color("#43ac6e"))
		draw_rect(Rect2(x,top-1,12,2), Color("#b1f96d"))
		var phase := fposmod(x * 1.74 + clock * 16, 28)
		draw_rect(Rect2(x + phase * 0.45,top + 6 + phase * 0.7,7,1), Color("#34866b"))
		if x % 48 == 0:
			draw_circle(Vector2(x,top - phase), 2, Color(0.75, 1, 0.45, 1 - phase/28), false, 1)
