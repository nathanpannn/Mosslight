export const regions=[
 ['Bamboo Forest','Jade wing','Catch insect','Look between the bamboo for bright beetles.',0x50ae66,[[-6,7],[7,0],[-8,-9]]],
 ['Coastal Village','Sea pearl','Reel in catch','Sail into shoals and catch sea fish.',0x329dcc,[[6,6],[-6,1],[4,-9]]],
 ['Snowy Highlands','Frost crystal','Gather ice','Steer your sled between ice arches. Allow room to brake.',0x97cbea,[[-6,7],[6,-1],[-3,-10]]],
 ['Enchanted Wetlands','Glow lily','Pick a lily','Paddle the canoe through the luminous reeds.',0x4ac3b2,[[7,7],[-7,-1],[6,-10]]],
 ['Ancient Ruins','Sunstone','Read carving','Match each stone to its carving to open the trail.',0xd48346,[[-6,6],[7,-2],[0,-10]]],
 ['Floating Archipelago','Sky opal','Pass through','Glide through the three golden hoops in order.',0x9972cf,[[5,6],[-6,0],[4,-10]]]
].map(([title,ore,act,tip,color,route])=>({title,ore,act,tip,color,route:route.map(([x,z])=>({x,z}))}))
