extends Node2D
## Each part is a tiny pixel sprite. Animate the limbs separately and keep
## both feet aligned to the grating throughout the stride.
const PALETTE := {
	"#": Color("#07101d"), "s": Color("#233449"), "t": Color("#327481"),
	"b": Color("#5cadb4"), "g": Color("#ab9b88"), "w": Color("#fff4cd"),
	"o": Color("#ff952b"), "r": Color("#ff4226"), "d": Color("#ac2630"),
	"c": Color("#25e5fd"), "i": Color("#e5ffff")
}
const HEAD := [
	"......##...##.......",
	"..##..#o#.#o#.......",
	"..#o#.#ro##ro#..##..",
	"...#ro#rro#rr###o#..",
	"...#drrdrrrdrrro#...",
	"....#ddrrddrrrd#....",
	".....##########.....",
	"....#ggwwwwwwww#....",
	"...#gwwwwwwwwwww#...",
	"..#ggwwwgg########..",
	"..#ggggg##ccccciic#.",
	".###ggg#s#tcccciic#.",
	".#wo#gg#s#########..",
	".#go#gggs#ggw#ww#...",
	"..###sggs#ww#s#s#...",
	"....##sss##g#s#s#...",
	".....###########...."
]
const COAT := [
	"..###########....",
	".#orrrroooooo##..",
	"#orrrrddddrrrr#..",
	".#ddd######ddd#..",
	"..###bbttt#####..",
	".#gg#bttts#o#t#..",
	".#ww#tttss###t#..",
	".#gg#tsss#tbt#...",
	"..###########....",
	"..#oo#gg#ooo#....",
	"..###########....",
	"..#tss###sss#...."
]
const BOOT := [".####..", "#sggs#.", "#ssts#.", "#sssss#", "#ggggo#", "#######"]
const GLOVE := [".####.", "#wwgg#", "#gggs#", ".#ss#.", "..##.."]
var head := _sprite(HEAD)
var coat := _sprite(COAT)
var boot := _sprite(BOOT)
var glove := _sprite(GLOVE)
var t := 0.0
var face := 1
var stride := 0
var bob := 0
var airborne := false

func _sprite(rows: Array) -> ImageTexture:
	var pixels := Image.create(rows[0].length(), rows.size(), false, Image.FORMAT_RGBA8)
	for y in rows.size():
		for x in rows[y].length():
			var key: String = rows[y][x]
			if key != ".":
				pixels.set_pixel(x, y, PALETTE[key])
	return ImageTexture.create_from_image(pixels)

func pose(clock: float, direction: int, running: bool, grounded: bool, vy: float, landing: float) -> void:
	t = clock
	face = direction
	airborne = not grounded
	stride = roundi(5 * sin(t * 18)) if running else 0
	if airborne:
		stride = 4 if vy < 0 else -3
	bob = roundi(landing * 2) - (1 if abs(stride) > 3 or (not running and sin(t * 4) > 0) else 0)
	queue_redraw()

func _draw() -> void:
	draw_set_transform(Vector2.ZERO, 0, Vector2(face, 1))
	# Loose scarf following a travelling wave.
	for i in range(16):
		var y := -20 + bob + roundi(2 * sin(t * 9 - i * 0.37)) - i / 4
		draw_rect(Rect2(-5-i,y,1,5), PALETTE["#"])
		draw_rect(Rect2(-5-i,y+1,1,3), PALETTE["d"])
		draw_rect(Rect2(-5-i,y+1,1,1), PALETTE["r"])
	for leg in [1, -1]:
		var x: int = leg * (3 + stride)
		var lift := 0
		if airborne:
			lift = 4 if leg == -1 else 1
		elif stride and cos(t * 18) * leg < 0:
			lift = 2
		draw_line(Vector2(leg*3,-10+bob), Vector2(x,-4-lift), PALETTE["#"], 7)
		draw_line(Vector2(leg*3,-10+bob), Vector2(x,-4-lift), PALETTE["t"], 4)
		draw_texture(boot, Vector2(x-3,-4-lift))
	_arm(Vector2(4,-17+bob), Vector2(8+stride,-14+bob))
	draw_texture(coat, Vector2(-9,-21+bob))
	_arm(Vector2(-5,-16+bob), Vector2(-7-stride,-13+bob))
	draw_texture(head, Vector2(-9,-36+bob))

func _arm(shoulder: Vector2, hand: Vector2) -> void:
	draw_line(shoulder, hand, PALETTE["#"], 6)
	draw_line(shoulder, hand, PALETTE["t"], 3)
	draw_texture(glove, hand - Vector2(2,2))
