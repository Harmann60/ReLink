"""Classroom scenarios with drawing coordinates and simulated demands."""
from .network import Community, Road, Scenario


def road(name, a, b, minutes, hours, path, blocked=False):
    return Road(name=name, a=a, b=b, minutes=minutes, hours=hours, path=path,
                blocked=blocked)


def sites(names, residents, coords):
    return [Community(name=n, population=p, x=x, y=y)
            for n, p, (x, y) in zip(names, residents, coords, strict=True)]


# Each path is the centreline between two site indices. Road times are symmetric.
def valley():
    return Scenario(
        id="valley", name="Valley", event="Fictional landslides",
        nodes=sites(
            ["Valley Hospital", "Pine Ridge", "Cedar Pass", "North Peak", "High Meadow",
             "West Bend", "River Gate", "Willow", "South Bank", "Oak Hollow", "East Bank"],
            [0, 1650, 1250, 950, 650, 2300, 760, 2100, 1400, 900, 480],
            [(388,211),(94,103),(287,82),(535,95),(711,83),(155,225),
             (664,218),(109,373),(334,375),(519,339),(711,379)]),
        roads=[
            road("Pine Road",1,2,12,2,"C146 69 146 122 197 112 S226 67 287 82"),
            road("Cedar Pass",2,0,19,3,"C299 128 330 105 331 150 S380 168 388 211",True),
            road("Summit Road",0,3,15,3,"C452 203 423 170 458 155 S528 149 535 95"),
            road("Meadow Link",3,4,10,1,"C586 68 597 116 639 110 S667 76 711 83",True),
            road("East Ridge",3,6,15,4,"C532 144 585 125 600 165 S648 188 664 218"),
            road("West Bend",0,5,14,4,"C327 252 303 202 254 224 S199 197 155 225",True),
            road("Willow Bridge",5,7,17,2,"C111 257 160 288 132 316 S98 334 109 373"),
            road("South Bridge",0,8,18,2,"C385 280 337 267 349 310 S316 343 334 375",True),
            road("Orchard Way",8,9,10,3,"C407 405 408 349 449 362 S487 337 519 339"),
            road("River Road",6,10,11,3,"C646 271 709 277 690 319 S704 355 711 379"),
            road("Lower Pass",0,6,22,5,"C445 259 508 192 557 225 S625 218 664 218"),
        ])


def city():
    return Scenario(
        id="city", name="Pune", event="Urban flooding",
        nodes=sites(
            ["City Hospital", "Tech Park", "North Colony", "University", "Civic Park",
             "West End", "Market", "Depot", "Lake View", "South Block", "Station"],
            [0,2300,2600,2700,900,3000,1350,1750,1800,4000,2050],
            [(375,211),(97,86),(307,86),(525,86),(705,86),(137,211),
             (690,211),(95,367),(310,367),(525,367),(704,367)]),
        roads=[
            road("College Road",1,2,5,2,"L307 86"),
            road("Park Avenue",2,3,8,3,"L525 86"),
            road("Civic Link",3,4,8,4,"L705 86",True),
            road("West Flyover",1,5,7,3,"V137 Q97 155 117 155 Q137 155 137 173 V211"),
            road("University Road",3,0,4,2,"V134 Q525 148 510 148 H390 Q375 148 375 163 V211",True),
            road("Ring Road",4,6,5,1,"V140 L690 170 V211",True),
            road("Hospital Road",5,0,6,4,"L375 211"),
            road("Market Road",0,6,6,5,"L690 211",True),
            road("West Underpass",5,7,7,2,"V311 L95 335 V367"),
            road("Canal Bridge",0,8,7,2,"V270 L310 311 V367"),
            road("Station Link",6,10,6,3,"V304 L704 340 V367"),
            road("Lake Road",7,8,14,3,"L310 367"),
            road("South Avenue",8,9,4,4,"L525 367"),
            road("Depot Road",9,10,6,3,"L704 367"),
        ])


def example():
    return Scenario(
        id="example", name="Two roads", event="Proposal example",
        nodes=sites(["District Hospital", "Village A", "Village B"], [0,3000,500],
                    [(406,110),(170,328),(643,323)]),
        roads=[
            road("Road X",0,1,12,4,"C368 192 305 142 296 199 S213 219 210 260 S161 285 170 328",True),
            road("Road Y",0,2,15,2,"C471 137 453 203 528 207 S562 275 607 271 S645 290 643 323",True),
        ])


def pune():
    """Stylized diagram for ten Pune corridors. Times and demand are hypothetical."""
    return Scenario(
        id="pune", name="Pune Central", event="Flood drill",
        nodes=sites(
            ["Sassoon area", "Shivajinagar", "Gokhale Rd", "Deccan",
             "Bajirao Rd", "Ghaseti Pul", "East Street", "Bund Garden Rd"],
            [0, 3200, 1900, 2650, 4100, 1550, 2100, 1200],
            [(548,185),(317,85),(107,85),(107,312),(316,238),(452,382),(685,330),(704,74)]),
        roads=[
            road("Shivajinagar link",0,1,6,4,"L317 85",True),
            road("Gokhale link",1,2,6,2,"L107 85"),
            road("Deccan link",2,3,4,2,"L107 312",True),
            road("Bajirao approach",3,4,4,2,"L316 238"),
            road("River crossing",4,1,3,3,"L317 85",True),
            road("Ghaseti approach",4,5,3,3,"L452 382"),
            road("Camp corridor",5,6,4,2,"L685 330"),
            road("East Street link",6,0,3,1,"L548 185"),
            road("Bund Garden link",7,0,5,2,"L548 185",True),
            road("Sassoon approach",4,0,5,3,"L548 185",True),
        ])


def kalpa():
    """Seven mapped Kinnaur links. Names describe areas served, times are simulated."""
    return Scenario(
        id="kalpa", name="Kinnaur, Himachal", event="Landslide drill",
        nodes=sites(
            ["Hospital approach", "Chini", "Peo junction", "Sharbo", "Kalpa",
             "Chungling", "Kothi", "Reckong Peo"],
            [0, 410, 630, 850, 2200, 760, 1100, 3400],
            [(430,254),(238,249),(504,145),(662,344),(105,361),
             (168,96),(405,65),(670,112)]),
        roads=[
            road("Chini approach",0,1,13,4,"L238 249",True),
            road("Hospital link",0,2,2,3,"L504 145",True),
            road("Sharbo road",0,3,11,2,"L662 344",True),
            road("Kalpa bends",1,4,9,3,"L105 361",True),
            road("Chungling road",1,5,8,2,"L168 96"),
            road("Kothi link",2,6,4,1,"L405 65",True),
            road("Peo town road",2,7,7,2,"L670 112"),
        ])
