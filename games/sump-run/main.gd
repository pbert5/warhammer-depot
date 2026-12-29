extends Node2D

const Course = preload("res://course.gd")
const SKYLINE = preload("res://hive.png")
const RUNNER = preload("res://runner.gd")
const FOUNDRY = preload("res://foundry.gd")
const MACHINERY = preload("res://machinery.gd")

var course := Course.new()
var player := RUNNER.new()
var platforms := FOUNDRY.new()
var effects := MACHINERY.new()
var web: JavaScriptObject
var camera := 0
var catwalks := Node2D.new()
var span := 640
var clock := 0.0
var landing := 0.0
var last_hud := []
var native_jump := false
var reduced_motion := false

func _ready() -> void:
	if OS.has_feature("web"):
		web = JavaScriptBridge.get_interface("Sump")
		reduced_motion = web.reducedMotion
	add_child(catwalks)
	catwalks.add_child(platforms)
	platforms.build(Course.LEDGES)
	catwalks.add_child(effects)
	effects.course = course
	catwalks.add_child(player)
	_update_view(0)

func _input(event: InputEvent) -> void:
	if web or not event is InputEventKey or not event.pressed or event.echo:
		return
	match event.keycode:
		KEY_SPACE, KEY_UP, KEY_W: native_jump = true
		KEY_ESCAPE, KEY_P, KEY_ENTER: course.toggle_pause()
		KEY_R: _restart()

func _restart() -> void:
	course = Course.new()
	course.state = "playing"
	effects.course = course
	effects.sparks.clear()
	clock = 0
	landing = 0
	last_hud.clear()

func _physics_process(dt: float) -> void:
	var axis := 0
	var jump := false
	var held := false
	if web:
		var buttons := int(web.readInput())
		if buttons & 32:
			_restart()
		elif buttons & 16:
			course.toggle_pause()
		axis = int(bool(buttons & 2)) - int(bool(buttons & 1))
		held = bool(buttons & 4)
		jump = bool(buttons & 8)
	else:
		axis = int(Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT)) - int(Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT))
		held = Input.is_key_pressed(KEY_SPACE) or Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP)
		jump = native_jump
		native_jump = false
	course.step(dt, axis, jump, held)
	if course.state == "paused" or (reduced_motion and course.state == "ready"):
		dt = 0
	clock += dt
	landing = maxf(0, landing - dt / 0.12)
	for event in course.events:
		if web:
			web.cue(event)
		match event:
			"jump", "land":
				if event == "land":
					landing = 1
				effects.burst(course.pos, Color("#f2b674"), 5, 62)
			"boost": effects.burst(course.pos, effects.ARC, 15, 99)
			"scrap": effects.burst(course.pos - Vector2(0,18), effects.GOLD, 11, 95)
			"hurt": effects.burst(course.pos - Vector2(0,10), effects.FLARE, 28, 167)
			"checkpoint", "won": effects.burst(course.pos - Vector2(0,32), effects.ARC, 32, 160)
	_update_view(dt)

func _update_view(dt: float) -> void:
	span = roundi(get_viewport_rect().size.x)
	camera = clampi(roundi(course.pos.x - span * 0.32), 0, int(Course.EXIT.x) + 100 - span)
	# Leave clearance under the HUD for high jumps on the upper catwalks.
	catwalks.position.y = maxf(0, 92 - roundf(course.pos.y))
	platforms.position.x = -camera
	effects.animate(dt, clock, camera, span)
	player.position = course.pos.round() - Vector2(camera, 2)
	player.visible = course.freeze <= 0
	player.pose(clock, course.facing, absf(course.velocity.x) > 10, course.grounded, course.velocity.y, landing)
	if web:
		var hud := [course.state, course.health, course.collected.size(), floori(course.elapsed * 10), course.beacon]
		if hud != last_hud:
			web.render(hud[0], hud[1], hud[2], hud[3], hud[4], Course.SCRAP.size())
			last_hud = hud
	queue_redraw()

func _draw() -> void:
	var parallax := roundf((900 - span) * camera / (Course.EXIT.x + 100 - span))
	draw_texture_rect(SKYLINE, Rect2(-parallax, 0, 900, 360), false)
	draw_rect(Rect2(0, 0, span, 360), Color("#07182e33"))
	# Silhouettes of sagging overhead power lines scroll faster than the skyline.
	for k in 3:
		var x := -int(camera * 0.45) % 408 + k * 408
		for strand in 2:
			var line := PackedVector2Array()
			for n in 25:
				var sag := sin(PI * n / 24) * (63 - strand * 11)
				line.append(Vector2(x + n * 17 - 84, roundf(sag - 22)))
			draw_polyline(line, Color("#071423"), 3 - strand * 2)
		draw_rect(Rect2(x + 115, 39, 10, 7), Color("#0b1322"))
		draw_rect(Rect2(x + 117, 45, 6, 3), Color("#ffad51"))
		draw_circle(Vector2(x + 120, 46), 10, Color("#ff943020"))
	for i in 42:
		var x := fposmod(i * 137 + clock * 12 - camera * 0.76, 660)
		var y := 355 - fposmod(i * 53 + clock * (9 + i % 17), 355)
		draw_rect(Rect2(x, y, 2, 1), Color("#ffc658aa") if i % 3 else Color("#aff1da88"))
