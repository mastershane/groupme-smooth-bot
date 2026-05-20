
import time
import thumby
import random

# 8x11 for 1 frames
man = bytearray([0,24,146,151,255,147,16,48,4,7,1,1,1,1,1,3])
manSprite = thumby.Sprite(8, 11, man)


# Start with 1 bee and add more every 10 seconds
bees = []
def random_bee_near_edge():
    edge = random.choice(['top', 'bottom', 'left', 'right'])
    if edge == 'top':
        x = random.randint(2, thumby.display.width - 3)
        y = 2
    elif edge == 'bottom':
        x = random.randint(2, thumby.display.width - 3)
        y = thumby.display.height - 3
    elif edge == 'left':
        x = 2
        y = random.randint(2, thumby.display.height - 3)
    else:  # right
        x = thumby.display.width - 3
        y = random.randint(2, thumby.display.height - 3)
    return (x, y)

totalBees = 0
stings = 0

# Set the FPS (without this call, the default fps is 30)
thumby.display.setFPS(60)

frame_count = 0
while(1):
    t0 = time.ticks_ms()   # Get time (ms)
    thumby.display.fill(0) # Fill canvas to black
    thumby.display.drawText(str(totalBees) + " Bees!!", 0, 0, 1)

    # Move man sprite based on button input
    # Initialize position if not already set
    if not hasattr(manSprite, 'user_x'):
        manSprite.user_x = int((thumby.display.width/2) - (8/2))
        manSprite.user_y = int((thumby.display.height/2) - (11/2))

    # Read button input
    if thumby.buttonU.pressed():
        manSprite.user_y -= 1
    if thumby.buttonD.pressed():
        manSprite.user_y += 1
    if thumby.buttonL.pressed():
        manSprite.user_x -= 1
    if thumby.buttonR.pressed():
        manSprite.user_x += 1

    # Keep man sprite within bounds
    manSprite.user_x = max(0, min(thumby.display.width - manSprite.width, manSprite.user_x))
    manSprite.user_y = max(0, min(thumby.display.height - manSprite.height, manSprite.user_y))

    manSprite.x = manSprite.user_x
    manSprite.y = manSprite.user_y

    if frame_count % (30 * 10) == 0:
        bees.append(random_bee_near_edge())
        totalBees += 1

    # Make bees move 10x slower by only updating their position every 10 frames
    move_bees = (frame_count % 10 == 0)
    man_cx = manSprite.x + manSprite.width // 2
    man_cy = manSprite.y + manSprite.height // 2
    new_bees = []
    collision = False
    for bee in bees:
        bx, by = bee
        if move_bees:
            dx = man_cx - bx
            dy = man_cy - by
            # Normalize direction to step by 1 pixel in x and/or y
            if dx != 0:
                bx += 1 if dx > 0 else -1
            if dy != 0:
                by += 1 if dy > 0 else -1
            # Keep bees within bounds
            bx = max(2, min(thumby.display.width - 3, bx))
            by = max(2, min(thumby.display.height - 3, by))
        # Check if bee is within the manSprite's bounding box
        if (
            manSprite.x <= bx < manSprite.x + manSprite.width and
            manSprite.y <= by < manSprite.y + manSprite.height
        ):
            collision = True
            stings += 1
            continue  # Remove this bee (do not add to new_bees)
        new_bees.append((bx, by))
        thumby.display.setPixel(bx, by, 1)

    bees = new_bees
    frame_count += 1

    if stings >= 4:
        thumby.display.fill(0)
        thumby.display.drawText("Killed by " + len(totalBees) + "bees", 10, 15, 1)
        thumby.display.drawText("A:Quit B:Restart", 0, 30, 1)
        if thumby.buttonA.justPressed():
           thumby.reset()
        if thumby.buttonB.justPressed():
            # Restart: reset game state and break out of this loop
            bees = []
            totalBees = 0
            stings = 0
            frame_count = 0
            if hasattr(manSprite, 'user_x'):
                manSprite.user_x = int((thumby.display.width/2) - (8/2))
                manSprite.user_y = int((thumby.display.height/2) - (11/2))

    if stings > 0 and stings < 4:
        paintext = ""
        for _ in range(stings):
            paintext += "Ow!"
        thumby.display.drawText(paintext, 0, 10, 1)

    if stings < 4:
         thumby.display.drawSprite(manSprite)
         
    thumby.display.update()
