extends RefCounted
## One-way catwalks. Position is the centre of the courier's boots, in pixels.
## Independent of render timing, input devices and the browser.

const LEDGES := [
	Vector3i(-50, 274, 260), Vector3i(259, 241, 112), Vector3i(423, 209, 112),
	Vector3i(590, 264, 196), Vector3i(856, 206, 104), Vector3i(1030, 171, 94),
	Vector3i(1190, 218, 204), Vector3i(1460, 266, 145), Vector3i(1704, 241, 84),
	Vector3i(1860, 170, 132), Vector3i(2055, 223, 102), Vector3i(2228, 270, 236),
	Vector3i(2567, 204, 116), Vector3i(2747, 151, 99), Vector3i(2916, 203, 185),
	Vector3i(3205, 249, 85), Vector3i(3360, 278, 214), Vector3i(3650, 204, 90),
	Vector3i(3810, 164, 85), Vector3i(3990, 231, 220), Vector3i(4315, 264, 84),
	Vector3i(4510, 209, 93), Vector3i(4678, 148, 99), Vector3i(4860, 220, 240)
]
const BEACONS := [Vector2(75, 274), Vector2(1260, 218), Vector2(2292, 270), Vector2(3420, 278)]
const EXIT := Vector2(5000, 220)
const SCRAP := [
	Vector2(246, 199), Vector2(312, 216), Vector2(481, 184), Vector2(676, 180),
	Vector2(823, 155), Vector2(909, 181), Vector2(1082, 146), Vector2(1331, 193),
	Vector2(1535, 187), Vector2(1744, 216), Vector2(1872, 115), Vector2(1955, 145),
	Vector2(2107, 198), Vector2(2380, 192), Vector2(2527, 160), Vector2(2627, 179),
	Vector2(2792, 126), Vector2(3011, 127), Vector2(3243, 224), Vector2(3505, 253),
	Vector2(3642, 166), Vector2(3851, 139), Vector2(4100, 147), Vector2(4358, 239),
	Vector2(4530, 184), Vector2(4697, 123), Vector2(4757, 123), Vector2(4908, 195)
]
# A grinder's horizontal travel stays within the middle of its gantry.
const GRINDERS := [Vector2(687, 257), Vector2(1538, 259), Vector2(2386, 263), Vector2(3010, 196), Vector2(4100, 224)]
const SPEED := 180.0
const GRAVITY := 1120.0
const JUMP := 367.0
const SUMP := 330.0
const MAX_HEALTH := 3

var pos := BEACONS[0] as Vector2
var velocity := Vector2.ZERO
var grounded := true
var air_jump := true
var facing := 1
var coyote := 0.0
var buffer := 0.0
var health := MAX_HEALTH
var beacon := 0
var collected := {}
var elapsed := 0.0
var freeze := 0.0
var state := "ready"
var events: Array[String] = []

func grinder(index: int) -> Vector2:
	return GRINDERS[index] + Vector2(17 * sin(elapsed * 2.5 + index), 0)

func toggle_pause() -> void:
	if state == "playing":
		state = "paused"
	elif state == "paused" or state == "ready":
		state = "playing"

func step(dt: float, axis: int, jump: bool, held: bool) -> void:
	events.clear()
	if state == "ready" and (axis != 0 or jump):
		state = "playing"
	if state != "playing":
		return
	elapsed += dt
	if freeze > 0:
		freeze -= dt
		if freeze <= 0:
			pos = BEACONS[beacon]
			grounded = true
			air_jump = true
			facing = 1
			events.append("respawn")
		return

	if axis != 0:
		facing = axis
	velocity.x = move_toward(velocity.x, axis * SPEED, (1530 if grounded else 1020) * dt)
	coyote = 0.1 if grounded else maxf(0.0, coyote - dt)
	buffer = 0.12 if jump else maxf(0.0, buffer - dt)
	if buffer > 0 and (coyote > 0 or air_jump):
		if coyote > 0:
			events.append("jump")
		else:
			air_jump = false
			events.append("boost")
		buffer = 0.0
		coyote = 0.0
		grounded = false
		velocity.y = -JUMP

	# Release early for a short hop. Pass up through grating, land from above.
	if not held and velocity.y < -155:
		velocity.y = -155
	velocity.y = minf(velocity.y + GRAVITY * dt, 620)
	var old_y := pos.y
	pos += velocity * dt
	pos.x = clampf(pos.x, 12, EXIT.x + 55)
	var was_grounded := grounded
	grounded = false
	if velocity.y >= 0:
		for ledge: Vector3i in LEDGES:
			if pos.x < ledge.x - 5 or pos.x > ledge.x + ledge.z + 5:
				continue
			if old_y <= ledge.y and pos.y >= ledge.y:
				pos.y = ledge.y
				velocity.y = 0
				grounded = true
				air_jump = true
				if not was_grounded:
					events.append("land")
				break

	if pos.y >= SUMP:
		_hit()
		return
	for i in GRINDERS.size():
		var blade := grinder(i)
		var nearest := Vector2(clampf(blade.x, pos.x - 6, pos.x + 6), clampf(blade.y, pos.y - 29, pos.y))
		if nearest.distance_squared_to(blade) < 14 * 14:
			_hit()
			return

	for i in SCRAP.size():
		if not collected.has(i) and (pos - Vector2(0, 17)).distance_to(SCRAP[i]) < 23:
			collected[i] = true
			events.append("scrap")
	if beacon + 1 < BEACONS.size() and pos.x >= BEACONS[beacon + 1].x:
		beacon += 1
		events.append("checkpoint")
	if pos.x >= EXIT.x - 8 and grounded and pos.y == EXIT.y:
		state = "won"
		velocity = Vector2.ZERO
		events.append("won")

func _hit() -> void:
	health -= 1
	velocity = Vector2.ZERO
	buffer = 0.0
	coyote = 0.0
	freeze = 0.52
	events.append("hurt")
	if health == 0:
		state = "lost"
