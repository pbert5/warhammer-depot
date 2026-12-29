extends SceneTree

const Course = preload("res://course.gd")
var failures: Array[String] = []

func check(condition: bool, message: String) -> void:
	if not condition:
		failures.append(message)
		printerr("FAIL: " + message)

func fresh() -> RefCounted:
	return Course.new()

func tick(game: RefCounted, seconds: float, axis: int = 0, jump: bool = false, held: bool = true) -> void:
	game.step(seconds, axis, jump, held)

func test_project_contract() -> void:
	check(ProjectSettings.get_setting("application/config/name", "") == "Sump Run", "project is named Sump Run")
	check(ProjectSettings.get_setting("display/window/size/viewport_width", 0) == 640, "viewport width is 640")
	check(ProjectSettings.get_setting("rendering/renderer/rendering_method", "") == "gl_compatibility", "web renderer uses Compatibility")
	check(FileAccess.get_file_as_string("res://export_presets.cfg").contains("variant/thread_support=false"), "web export is single-threaded")

func test_controls_and_jumps() -> void:
	var game := fresh()
	var start: Vector2 = game.pos
	tick(game, 0.25)
	check(game.state == "ready" and game.pos == start, "idle title state does not drift")
	game.toggle_pause()
	check(game.state == "playing", "toggle starts the run")
	game.toggle_pause()
	tick(game, 0.5, 1)
	check(game.state == "paused" and game.pos == start, "pause freezes motion")
	game.toggle_pause()
	tick(game, 0.01, 1, true, true)
	check(game.state == "playing" and game.velocity.y < 0, "jump starts with upward velocity")
	var fast_up: float = game.velocity.y
	tick(game, 0.05, 1, false, false)
	check(game.velocity.y > fast_up, "releasing jump shortens the arc")
	var game2 := fresh()
	tick(game2, 0.01, 1, true, true)
	var old_vy: float = game2.velocity.y
	tick(game2, 0.22, 1)
	check(not game2.grounded, "first jump remains airborne")
	tick(game2, 0.01, 1, true, true)
	check(game2.velocity.y <= old_vy and game2.air_jump == false, "air jump consumes the second jump")
	check(game2.events.has("boost"), "air jump reports boost event")

func test_collection_and_checkpoint() -> void:
	var game := fresh()
	game.state = "playing"
	game.pos = Vector2(246, 199)
	tick(game, 0.01)
	check(game.collected.has(0), "scrap is collected at its pickup radius")
	var count: int = game.collected.size()
	tick(game, 0.01)
	check(game.collected.size() == count, "collected scrap cannot be collected twice")
	game.pos = Course.BEACONS[1]
	tick(game, 0.01)
	check(game.beacon == 1 and game.events.has("checkpoint"), "crossing a beacon advances checkpoint")

func test_hazards_and_respawn() -> void:
	var game := fresh()
	game.state = "playing"
	game.beacon = 1
	game.pos = Vector2(1260, 330)
	game.velocity = Vector2.ZERO
	tick(game, 0.01, 0)
	check(game.freeze > 0 and game.health == 2 and game.events.has("hurt"), "sump hazard costs one health")
	tick(game, 0.6)
	check(game.pos == Course.BEACONS[1] and game.events.has("respawn"), "respawn returns to active beacon")
	game.state = "playing"
	game.pos = game.grinder(0)
	tick(game, 0.01)
	check(game.health == 1 and game.events.has("hurt"), "grinder hazard costs one health")
	tick(game, 0.6)
	game.state = "playing"
	game.pos = Vector2(1260, 330)
	tick(game, 0.01)
	check(game.health == 0 and game.state == "lost", "third hit ends the run")
	check(game.state == "lost", "lost state remains terminal")

func test_jump_grace() -> void:
	var game := Course.new()
	game.pos.x = 216
	game.step(1.0/60, 1, false, false)
	game.step(1.0/60, 1, true, true)
	check(game.events.has("jump") and game.air_jump, "coyote time keeps the air jump available")
	game.step(1.0/60, 1, true, true)
	game.step(1.0/60, 1, true, true)
	check(not game.events.has("boost"), "no third jump")
	game.pos = Vector2(310, 240)
	game.velocity = Vector2(0, 80)
	game.step(1.0/60, 0, true, true)
	check(game.grounded, "land on a one-way platform while descending")
	game.step(1.0/60, 0, false, true)
	check(game.events.has("jump"), "a buffered press takes effect on landing")

func test_replay() -> void:
	# Recorded 60 Hz input sequence. Hold right from spawn, release and
	# re-press jump on these frames, including boosts and late edge jumps.
	var presses := [52, 106, 149, 196, 227, 302, 357, 438, 484, 521, 576,
		599, 643, 701, 762, 801, 822, 875, 924, 970, 1016, 1079, 1166, 1191,
		1229, 1281, 1335, 1385, 1441, 1475, 1507, 1538, 1575]
	var game := Course.new()
	for frame in 1700:
		game.step(1.0/60, 1, frame in presses, frame + 1 not in presses)
		if game.state == "won":
			break
	check(game.state == "won", "reach the lift using only movement and jump")
	check(game.beacon == 3 and game.health == 3, "clear all sectors unhurt")
	check(game.collected.size() == Course.SCRAP.size(), "all scrap is obtainable in one run")
	print("Replay finished in %.2fs with %d scrap and %d lives" % [game.elapsed, game.collected.size(), game.health])

func _init() -> void:
	test_project_contract()
	test_controls_and_jumps()
	test_collection_and_checkpoint()
	test_hazards_and_respawn()
	test_jump_grace()
	test_replay()
	if failures.is_empty():
		print("Sump Run deterministic tests passed")
		quit(0)
	else:
		printerr("Sump Run deterministic tests failed: %d" % failures.size())
		quit(1)
