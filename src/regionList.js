export const regions=[
 ['Bamboo Forest','Jade wing','Catch insect','Stop beside a beetle and let it settle.',0x50ae66,[[-6,7],[7,0],[-8,-9]]],
 ['Coastal Village','Sea pearl','Reel in catch','Sail into a shoal. Interact on the green flash to reel in.',0x329dcc,[[6,6],[-6,1],[4,-9]]],
 ['Snowy Highlands','Frost crystal','Gather ice','Steer your sled between ice arches. Release to brake. Look for the ice cave beyond.',0x97cbea,[[-6,7],[6,-1],[-3,-10]]],
 ['Enchanted Wetlands','Glow lily','Pick a lily','Paddle the canoe through the luminous reeds.',0x4ac3b2,[[7,7],[-7,-1],[6,-10]]],
 ['Ancient Ruins','Sunstone','Read carving','Match each stone to its carving to open the trail.',0xd48346,[[-6,6],[7,-2],[0,-10]]],
 ['Floating Archipelago','Sky opal','Pass through','Glide through the hoops. Ride the central spiral for bonus high rings.',0x9972cf,[[5,6],[-6,0],[4,-10]]]
].map(([title,ore,act,tip,color,route])=>({title,ore,act,tip,color,route:route.map(([x,z])=>({x,z}))}))
