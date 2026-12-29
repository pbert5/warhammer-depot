extends Node2D
## The Sump Runner, a hand-drawn original courier sprite.
## The controller owns motion. This node only owns the pose and its pixel clusters.

const INK := Color("#101a25")
const DEEP := Color("#172a36")
const TEAL := Color("#245362")
const TEAL_HI := Color("#397c82")
const IVORY := Color("#e7dfc4")
const IVORY_HI := Color("#fff5d6")
const CYAN := Color("#52e4e1")
const CYAN_HI := Color("#c4ffff")
const VERMILION := Color("#d84d35")
const ORANGE := Color("#ff9146")
const SCARF := Color("#d6473b")
const SCARF_HI := Color("#ff7250")
const RUBBER := Color("#27333a")

var _clock := 0.0
var _facing := 1
var _running := false
var _grounded := true
var _vertical_speed := 0.0
var _landing := 0.0

## direction is -1 or 1. landing is a short-lived 0..1 impact flash.
func pose(clock: float, direction: int, running: bool, grounded: bool, vy: float, landing: float) -> void:
	_clock = clock
	_facing = -1 if direction < 0 else 1
	_running = running
	_grounded = grounded
	_vertical_speed = vy
	_landing = clampf(landing, 0.0, 1.0)
	queue_redraw()

func _draw() -> void:
	# Draw one clean right-facing sprite, then mirror it for the left-facing pose.
	draw_set_transform(Vector2.ZERO, 0.0, Vector2(_facing, 1.0))
	var stride := 0.0
	if _grounded and _running:
		stride = sin(_clock * 16.0) * 2.0
	var bob := 0.0
	if _grounded and _running:
		bob = absf(sin(_clock * 16.0)) * 0.6
	elif _grounded:
		bob = sin(_clock * 3.0) * 0.25
	var impact := _landing * 1.5

	# Scarf and backpack sit behind the silhouette and make the run readable.
	_draw_scarf(bob, stride)
	_draw_backpack(bob)

	# Rear leg, boot and sole. The one-pixel dark keyline keeps clusters crisp.
	# The rear leg is deliberately opposite phase to the leading leg.
	_draw_leg(-3.0, -7.0 + bob + impact, -stride * 0.8, false)
	# Front leg is planted in a run, tucked in an air pose, or braced on landing.
	var front_knee := stride if _grounded else (-1.0 if _vertical_speed < 0.0 else 1.0)
	_draw_leg(3.0, -7.0 + bob + impact, front_knee, true)

	# Compact body armour, shoulder guards, belt and the little lamp at the chest.
	_rect(Rect2(-8, -21 + bob + impact, 16, 14), INK)
	_rect(Rect2(-6, -20 + bob + impact, 13, 11), TEAL)
	_rect(Rect2(-5, -19 + bob + impact, 11, 5), TEAL_HI)
	_rect(Rect2(-6, -12 + bob + impact, 13, 3), DEEP)
	_rect(Rect2(2, -17 + bob + impact, 3, 3), CYAN)
	_rect(Rect2(3, -17 + bob + impact, 1, 1), CYAN_HI)
	_rect(Rect2(-7, -11 + bob + impact, 14, 2), ORANGE)
	_rect(Rect2(-5, -11 + bob + impact, 3, 1), IVORY_HI)

	# Gloves swing as small, readable blocks. The leading hand reaches ahead.
	var arm_swing := stride * 0.7 if _grounded else (-1.0 if _vertical_speed < 0 else 1.0)
	_draw_arm(-7.0, -17.0 + bob + impact, -arm_swing, false)
	_draw_arm(7.0, -17.0 + bob + impact, arm_swing, true)

	# Helmet, visor, mohawk and antenna are the identity cluster.
	_draw_helmet(bob + impact)

	# A landing sparkle is a graphic cue, not a particle dependency.
	if _landing > 0.05:
		var spark := int(ceil(_landing * 3.0))
		_line(Vector2(-10, -1), Vector2(-10 - spark, -1), IVORY_HI, 1.0)
		_line(Vector2(9, -2), Vector2(9 + spark, -2), IVORY_HI, 1.0)

	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)

func _draw_scarf(bob: float, stride: float) -> void:
	var flutter := sin(_clock * 11.0 + stride) * 2.0
	_poly(PackedVector2Array([Vector2(-5, -19 + bob), Vector2(-10, -18 + bob), Vector2(-16, -20 + flutter + bob), Vector2(-16, -17 + flutter + bob), Vector2(-8, -15 + bob), Vector2(-4, -16 + bob)]), INK)
	_poly(PackedVector2Array([Vector2(-6, -18 + bob), Vector2(-10, -17 + bob), Vector2(-15, -19 + flutter + bob), Vector2(-15, -18 + flutter + bob), Vector2(-8, -16 + bob), Vector2(-5, -16 + bob)]), SCARF)
	_line(Vector2(-9, -17 + bob), Vector2(-14, -18 + flutter + bob), SCARF_HI, 1.0)

func _draw_backpack(bob: float) -> void:
	_rect(Rect2(-10, -20 + bob, 5, 9), INK)
	_rect(Rect2(-9, -19 + bob, 4, 7), DEEP)
	_rect(Rect2(-9, -17 + bob, 3, 2), TEAL_HI)
	_rect(Rect2(-11, -13 + bob, 2, 2), ORANGE)

func _draw_leg(x: float, y: float, bend: float, leading: bool) -> void:
	var knee_x := x + (bend * (1.5 if leading else -1.2))
	var knee_y := y + absf(bend) * 1.2
	_poly(PackedVector2Array([Vector2(x - 3, y), Vector2(x + 3, y), Vector2(knee_x + 2, knee_y + 5), Vector2(knee_x - 2, knee_y + 6)]), INK)
	_rect(Rect2(knee_x - 2, knee_y + 2, 4, 5), TEAL)
	_rect(Rect2(knee_x - 1, knee_y + 2, 2, 2), TEAL_HI)
	# Oversized soles sell the weight and keep the feet legible at small scale.
	_rect(Rect2(knee_x - 3, knee_y + 7, 7, 3), INK)
	_rect(Rect2(knee_x - 2, knee_y + 7, 5, 1), RUBBER)
	_rect(Rect2(knee_x + 1, knee_y + 8, 3, 1), ORANGE)

func _draw_arm(x: float, y: float, swing: float, leading: bool) -> void:
	var hand_x := x + (swing * 1.4) + (2.0 if leading else -1.0)
	var hand_y := y + absf(swing) * 1.1 + 3.0
	_poly(PackedVector2Array([Vector2(x - 2, y - 2), Vector2(x + 2, y - 2), Vector2(hand_x + 1, hand_y), Vector2(hand_x - 2, hand_y + 1)]), INK)
	_rect(Rect2(x - 1, y - 1, 3, 4), TEAL_HI)
	_rect(Rect2(hand_x - 2, hand_y, 4, 3), INK)
	_rect(Rect2(hand_x - 1, hand_y, 2, 2), IVORY)

func _draw_helmet(bob: float) -> void:
	# Mohawk fans backwards like a warning pennant.
	_poly(PackedVector2Array([Vector2(-5, -29 + bob), Vector2(-9, -35 + bob), Vector2(-6, -33 + bob), Vector2(-4, -37 + bob), Vector2(-1, -32 + bob), Vector2(2, -35 + bob), Vector2(4, -29 + bob)]), INK)
	_poly(PackedVector2Array([Vector2(-4, -29 + bob), Vector2(-7, -34 + bob), Vector2(-5, -32 + bob), Vector2(-3, -35 + bob), Vector2(-1, -31 + bob), Vector2(2, -33 + bob), Vector2(3, -29 + bob)]), VERMILION)
	_rect(Rect2(-5, -34 + bob, 2, 2), ORANGE)
	_rect(Rect2(0, -33 + bob, 2, 2), ORANGE)

	# Broad ivory dome, dark rim, and the cyan visor slit.
	_poly(PackedVector2Array([Vector2(-9, -29 + bob), Vector2(-7, -34 + bob), Vector2(5, -34 + bob), Vector2(9, -29 + bob), Vector2(8, -23 + bob), Vector2(-8, -23 + bob)]), INK)
	_poly(PackedVector2Array([Vector2(-7, -29 + bob), Vector2(-5, -32 + bob), Vector2(4, -32 + bob), Vector2(7, -29 + bob), Vector2(6, -24 + bob), Vector2(-6, -24 + bob)]), IVORY)
	_rect(Rect2(-5, -32 + bob, 8, 2), IVORY_HI)
	_rect(Rect2(-7, -27 + bob, 14, 4), INK)
	_rect(Rect2(-6, -27 + bob, 12, 2), CYAN)
	_rect(Rect2(3, -27 + bob, 4, 1), CYAN_HI)
	_rect(Rect2(-8, -24 + bob, 16, 2), TEAL_HI)
	_rect(Rect2(-5, -24 + bob, 2, 1), IVORY_HI)
	# Tiny vox-caster and antenna catch the light.
	_rect(Rect2(7, -29 + bob, 3, 3), INK)
	_rect(Rect2(8, -29 + bob, 2, 2), ORANGE)
	_line(Vector2(-8, -31 + bob), Vector2(-10, -34 + bob), IVORY_HI, 1.0)
	_rect(Rect2(-11, -35 + bob, 2, 2), CYAN)
	# Repaint the crest over the dome so its silhouette reads at browser scale.
	_poly(PackedVector2Array([Vector2(-6, -30 + bob), Vector2(-11, -37 + bob), Vector2(-8, -35 + bob), Vector2(-6, -40 + bob), Vector2(-3, -34 + bob), Vector2(0, -38 + bob), Vector2(3, -33 + bob), Vector2(6, -36 + bob), Vector2(6, -29 + bob)]), INK)
	_poly(PackedVector2Array([Vector2(-5, -30 + bob), Vector2(-9, -36 + bob), Vector2(-7, -34 + bob), Vector2(-5, -38 + bob), Vector2(-3, -33 + bob), Vector2(0, -36 + bob), Vector2(2, -32 + bob), Vector2(5, -34 + bob), Vector2(5, -30 + bob)]), VERMILION)
	_rect(Rect2(-7, -36 + bob, 2, 2), ORANGE)
	_rect(Rect2(-1, -34 + bob, 2, 2), ORANGE)

func _rect(rect: Rect2, color: Color) -> void:
	draw_rect(rect, color)

func _poly(points: PackedVector2Array, color: Color) -> void:
	draw_colored_polygon(points, color)

func _line(from: Vector2, to: Vector2, color: Color, width: float) -> void:
	draw_line(from, to, color, width, false)
