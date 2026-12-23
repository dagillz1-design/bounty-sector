import type { Perk } from "../loot";
import { factionRedLevel, gates, maxLevel } from "../progression.ts";

// Silhouettes drawn by components/ItemIcon.tsx.
export type Archetype =
  | "pistol"
  | "carbine"
  | "scattergun"
  | "ion"
  | "sniper"
  | "arc"
  | "repeater"
  | "launcher"
  | "detonator"
  | "blade"
  | "jacket"
  | "plate"
  | "visor"
  | "tvisor"
  | "mask"
  | "cloak"
  | "belt"
  | "jetpack"
  | "speeder"
  | "starship"
  | "stim"
  | "chip"
  | "insignia";
export type Tag = "ENDGAME" | "FACTION";
// A named perk on top of an exclusive's eight rolls. LP and drop are percent.
export type Signature = { stats: Perk[]; lp?: number; drop?: number };
export type CatalogItem = {
  name: string;
  flavorText: string;
  // Index into rarity, Common through Beskar.
  rarity: number;
  // Index into slots, Primary Weapon through Cloak/Utility.
  slot: number;
  minLevel: number;
  archetype: Archetype;
  tag?: Tag;
  // Index into factions. Only its Rank 10 Quartermaster stocks the item.
  faction?: number;
  signature?: Signature;
};
type Row = [name: string, flavorText: string, archetype: Archetype];

// Open loot, by rarity then slot. The Slicer and the Fabricator draw from here.
const rows: Row[][][] = [
  // Common
  [
    [
      [
        "Rusted DL-18 Holdout",
        "A sand-pitted sidearm with a loose trigger.",
        "pistol",
      ],
      [
        "Moisture Farmer's Slugthrower",
        "Cheap kinetic pistol used to scare off womp rats.",
        "pistol",
      ],
      [
        "Surplus Fleet Carbine",
        "Mass-produced blaster with a rattling stock.",
        "carbine",
      ],
      [
        "Jawa-Patched Blaster Pistol",
        "Held together with copper wire and hope.",
        "pistol",
      ],
      [
        "Dockworker's Stun-Bat Blaster",
        "Low-output utility pistol common in Mos Eisley.",
        "pistol",
      ],
    ],
    [
      [
        "Salvaged Ion Prod",
        "Stripped from a broken droid-restraint rig.",
        "ion",
      ],
      [
        "Cracked Arc-Pistol",
        "Spits erratic blue bolts that short-circuit cheap shields.",
        "arc",
      ],
      [
        "Scrapyard Static Rifle",
        "Heavy, awkward, and smells like ozone.",
        "ion",
      ],
      ["Jawa Ionizer Mk. I", "A repurposed droid-disabling carbine.", "ion"],
      [
        "Flickering Pulse Blaster",
        "Unreliable capacitor, decent against droids.",
        "arc",
      ],
    ],
    [
      [
        "Dented Frag Canister",
        "Old-model explosive with a sticky pin.",
        "detonator",
      ],
      [
        "Mining Charge Pack",
        "Stolen from an Outer Rim ore refinery.",
        "detonator",
      ],
      [
        "Pipe-Built Micro-Launcher",
        "Single-shot scrap tube with heavy recoil.",
        "launcher",
      ],
      [
        "Surplus Flash-Detonator",
        "Loud, messy, and effective in tight alleys.",
        "detonator",
      ],
      [
        "Jury-Rigged Mortar Tube",
        "Fires unstable chemical shells.",
        "launcher",
      ],
    ],
    [
      [
        "Patched Bantha-Hide Vest",
        "Smells terrible, stops a grazing shot.",
        "jacket",
      ],
      [
        "Rusted Plastoid Chestplate",
        "Scavenged from a forgotten skirmish.",
        "plate",
      ],
      [
        "Torn Spacer Flight Suit",
        "Thin thermal lining with duct-taped seams.",
        "jacket",
      ],
      [
        "Dockyard Hazard Apron",
        "Heavy rubberized gear meant for welding.",
        "jacket",
      ],
      [
        "Scavenger's Scrap-Plate",
        "Mismatched metal panels strapped over cloth.",
        "plate",
      ],
    ],
    [
      [
        "Cracked Sand-Goggles",
        "Keeps Tatooine grit out of your eyes.",
        "visor",
      ],
      [
        "Surplus Trooper Bucket",
        "Scuffed white plastoid with a dead comm-link.",
        "tvisor",
      ],
      [
        "Weathered Cloth Headwrap",
        "Basic desert protection favored by drifters.",
        "visor",
      ],
      [
        "Rusted Welding Visor",
        "Heavy iron mask with a narrow viewing slit.",
        "tvisor",
      ],
      [
        "Cheap Breath-Mask",
        "Filters out spice fumes and refinery smog.",
        "mask",
      ],
    ],
    [
      [
        "Frayed Desert Poncho",
        "Sun-bleached fabric that hides a holster.",
        "cloak",
      ],
      [
        "Worn Leather Bandolier",
        "Holds extra power packs and loose credits.",
        "belt",
      ],
      [
        "Canvas Smuggler's Sash",
        "A few hidden pockets for small contraband.",
        "belt",
      ],
      [
        "Torn Cargo Tarp Cloak",
        "Rough, waterproof, and completely unsubtle.",
        "cloak",
      ],
      ["Scuffed Utility Belt", "Basic pouches with a rusty buckle.", "belt"],
    ],
  ],
  // Uncommon
  [
    [
      [
        "Dune-Runner Blaster Pistol",
        "Sealed against sand with a crisp hair-trigger.",
        "pistol",
      ],
      [
        "Corellian Pocket Carbine",
        "Compact, reliable, and favored by freighter crews.",
        "carbine",
      ],
      [
        "Rodian Tracking Pistol",
        "Extended barrel for steadier mid-range shots.",
        "pistol",
      ],
      [
        "Cantina Brawler's Scattergun",
        "Wide-spread blaster built for close quarters.",
        "scattergun",
      ],
      [
        "Outlaw's Dual-Cell Blaster",
        "Modified power pack for rapid follow-up taps.",
        "pistol",
      ],
    ],
    [
      [
        "Tuned Ion Carbine",
        "Clean shield-stripping bolts with steady cooling.",
        "ion",
      ],
      [
        "Slicer's Feedback Pistol",
        "Disrupts droid optics and personal deflectors.",
        "arc",
      ],
      [
        "Nar Shaddaa Arc-Rifle",
        "Street-modified emitter with a bright cyan discharge.",
        "arc",
      ],
      [
        "Sonic Detuner",
        "Fires concussive waves that rattle armored targets.",
        "arc",
      ],
      [
        "Droid-Hunter's Pulse Gun",
        "Favored by scrapyard bounty trackers.",
        "ion",
      ],
    ],
    [
      [
        "Class-C Thermal Detonator",
        "Standard underworld explosive with a reliable timer.",
        "detonator",
      ],
      [
        "Wrist-Mounted Flare Rocket",
        "High-heat micro-missile for armored foes.",
        "launcher",
      ],
      [
        "Repeating Light Blaster",
        "Bulky barrel that chews through heavy ordnance.",
        "repeater",
      ],
      [
        "Concussion Grenade Belt",
        "Packs a tight shockwave in enclosed corridors.",
        "detonator",
      ],
      [
        "Pyke Demolition Charge",
        "Shaped breaching charge used on vault doors.",
        "detonator",
      ],
    ],
    [
      [
        "Reinforced Spacer Jacket",
        "Padded blast-weave hidden under dark leather.",
        "jacket",
      ],
      [
        "Mercenary Flak Vest",
        "Standard-issue protection for Outer Rim escorts.",
        "jacket",
      ],
      [
        "Gamorrean Studded Harness",
        "Thick hide reinforced with bronze plates.",
        "plate",
      ],
      [
        "Corellian Blast-Weave Tunic",
        "Lightweight, flexible, and scorch-resistant.",
        "jacket",
      ],
      [
        "Bounty Tracker's Cuirass",
        "Painted durasteel chestplate with ammo loops.",
        "plate",
      ],
    ],
    [
      [
        "Desert Recon Visor",
        "Tinted polarized lens with basic rangefinding.",
        "visor",
      ],
      [
        "Smuggler's Comm-Headset",
        "Encrypted ear-piece and lightweight brow guard.",
        "visor",
      ],
      [
        "Pyke Respirator Mask",
        "Filters toxic gases in lower-city spice dens.",
        "mask",
      ],
      [
        "Reinforced Swoop Helmet",
        "Aerodynamic shell built for high-speed crashes.",
        "tvisor",
      ],
      [
        "Scavenger's Tech-Cowl",
        "Hooded visor wired with salvaged night-optics.",
        "visor",
      ],
    ],
    [
      [
        "Waxed Dust-Cloak",
        "Shrugs off sandstorms and acid rain alike.",
        "cloak",
      ],
      [
        "Tactical Ammo Rig",
        "Quick-draw harness for Special and Heavy cells.",
        "belt",
      ],
      [
        "Hutt-Runner's Smuggling Cape",
        "Lined with scanner-baffling foil.",
        "cloak",
      ],
      ["Reinforced Gunbelt", "Balanced holster rig for faster draws.", "belt"],
      [
        "Weathered Nomad Mantle",
        "Heavy desert weave with hidden knife sheaths.",
        "cloak",
      ],
    ],
  ],
  // Rare
  [
    [
      [
        "DL-44 Heavy Blaster",
        "Iconic high-impact sidearm with illegal power mods.",
        "pistol",
      ],
      [
        "EE-3 Syndicate Carbine",
        "Burst-fire bounty rifle with a sharp scope.",
        "carbine",
      ],
      [
        "Westar-34 Twin-Coil",
        "Sleek Dallorian-alloy pistol that never overheats.",
        "pistol",
      ],
      [
        "Corellian Security Repeater",
        "Precision-machined carbine from CorSec armories.",
        "carbine",
      ],
      [
        "Mandalorian Sidearm Mk. IV",
        "Balanced, brutal, and built for desert warfare.",
        "pistol",
      ],
    ],
    [
      [
        "DEMP-2 Ion Rifle",
        "Military-grade shield-shredder used on heavy droids.",
        "ion",
      ],
      [
        "T-7 Prototype Disruptor",
        "Banned across twelve systems for its lethal output.",
        "sniper",
      ],
      [
        "Black Sun Arc-Caster",
        "Chains high-voltage energy across energy shields.",
        "arc",
      ],
      [
        "Geonosian Sonic Blaster",
        "Fires focused acoustic spheres that bypass deflectors.",
        "arc",
      ],
      [
        "Imperial Recon Ion-Sniper",
        "Long-barrel shield breaker with cold-blue optics.",
        "sniper",
      ],
    ],
    [
      [
        "Z-6 Rotary Cannon",
        "Six-barrel heavy repeater that melts cover.",
        "repeater",
      ],
      [
        "PLX-1 Guided Launcher",
        "Smart-tracking micro-missiles for tough targets.",
        "launcher",
      ],
      [
        "Class-A Thermal Detonator",
        "Baradium-core sphere that commands instant respect.",
        "detonator",
      ],
      [
        "Valken-38x Heavy Rifle",
        "Massive long-range ordnance rifle.",
        "sniper",
      ],
      [
        "Mandalorian Wrist-Rocket Pod",
        "Compact gauntlet launcher with high-explosive tips.",
        "launcher",
      ],
    ],
    [
      [
        "Durasteel Bounty Plate",
        "Custom-fitted torso armor with weathered kill-stripes.",
        "plate",
      ],
      [
        "Black Sun Enforcer Coat",
        "Armored trench coat with concealed ceramic plates.",
        "jacket",
      ],
      [
        "Imperial Scout Chest-Rig",
        "Lightweight tactical plating built for mobility.",
        "plate",
      ],
      [
        "Pyke Syndicate Carapace",
        "Segmented obsidian armor worn by spice-vault guards.",
        "plate",
      ],
      [
        "Corellian Flight-Armor",
        "Vacuum-sealed combat suit with integrated shielding.",
        "jacket",
      ],
    ],
    [
      [
        "Bounty Guild Rangefinder Helm",
        "Full-face visor with automated target-tracking.",
        "tvisor",
      ],
      [
        "CorSec Tactical Helmet",
        "Clean matte-gray shell with HUD overlays.",
        "tvisor",
      ],
      [
        "Rodian Stalker Optics",
        "Multi-spectrum lenses tuned for dim cantinas and ruins.",
        "visor",
      ],
      [
        "Imperial Recon Bucket",
        "Angular white-and-gunmetal helmet with clear comms.",
        "tvisor",
      ],
      [
        "Cyber-Slicer Neural Visor",
        "Interfaces directly with security terminals and droids.",
        "visor",
      ],
    ],
    [
      [
        "Armorweave Hunter's Cloak",
        "Blaster-resistant drape that turns glancing bolts.",
        "cloak",
      ],
      [
        "Thruster-Assisted Pack",
        "Short-burst jump pack for rapid repositioning.",
        "jetpack",
      ],
      [
        "Smuggler's Holo-Shroud",
        "Distorts thermal signatures in dark alleys.",
        "cloak",
      ],
      [
        "Guild Master's Bandolier",
        "Custom-stitched rig with quick-release ordnance clips.",
        "belt",
      ],
      [
        "Bespin Cloud-Guard Cape",
        "Weighted ceremonial cloak lined with impact mesh.",
        "cloak",
      ],
    ],
  ],
  // Legendary
  [
    [
      [
        "Amban Phase-Pulse Blaster",
        "Long-barrel frontier rifle with devastating stopping power.",
        "sniper",
      ],
      [
        "Relby-v10 Micro-Blaster",
        "Trandoshan hunter's favorite, modified for lethal accuracy.",
        "pistol",
      ],
      [
        "Krayt-Fang Heavy Pistol",
        "Custom-engraved outlaw revolver-blaster with amber coils.",
        "pistol",
      ],
      [
        "Night-Sister's Whisper Carbine",
        "Suppressed matte-black blaster with zero muzzle flash.",
        "carbine",
      ],
    ],
    [
      [
        "DXR-6 Black-Market Disruptor",
        "Vaporizes heavy energy shields on contact.",
        "sniper",
      ],
      [
        "IG-Series Overcharged Ion Cannon",
        "Salvaged from a rogue assassin droid's chassis.",
        "ion",
      ],
      [
        "Corellian Arc-Storm Rifle",
        "Fires twin braided lightning bolts that fry cybernetics.",
        "arc",
      ],
      [
        "Chiss Maser Carbine",
        "Exotic kinetic-energy hybrid from the Unknown Regions.",
        "ion",
      ],
    ],
    [
      [
        "RPS-6 Smart-Rocket Launcher",
        "Lock-on anti-armor launcher favored by mercenaries.",
        "launcher",
      ],
      [
        "TL-50 Heavy Repeater",
        "Imperial special-forces weapon with concussion alt-fire.",
        "repeater",
      ],
      [
        "Hutt-Breaker Thermal Mortar",
        "Fires high-yield baradium shells.",
        "launcher",
      ],
      [
        "Whistling-Bird Gauntlet",
        "Fires a swarm of guided micro-munitions.",
        "launcher",
      ],
    ],
    [
      [
        "Death Trooper Spec-Ops Plate",
        "Reflec-coated obsidian armor that absorbs sensor scans.",
        "plate",
      ],
      [
        "Mandalorian Alloy Cuirass",
        "Durasteel-beskar blend forged for high-heat bounties.",
        "plate",
      ],
      [
        "Hutt Cartel Vanguard Rig",
        "Gilded heavy armor built to survive cantina ambushes.",
        "plate",
      ],
      [
        "Shadow-Runner Stealth Suit",
        "Form-fitting kinetic-weave favored by elite smugglers.",
        "jacket",
      ],
    ],
    [
      [
        "Death Trooper Vocoder Helm",
        "Glossy black tactical helmet with scrambled comms.",
        "tvisor",
      ],
      [
        "Guild-Master's T-Visor",
        "Battle-scarred bounty helmet with 360-degree threat radar.",
        "tvisor",
      ],
      [
        "Pyke High-Lord Mask",
        "Ornate bronze-and-obsidian helmet with toxin filters.",
        "mask",
      ],
      [
        "Slicer's Apex Neural Crown",
        "Military-grade decryption visor with glowing cyan optics.",
        "visor",
      ],
    ],
    [
      [
        "Z-6 Mandalorian Jetpack",
        "Full-flight combat pack with integrated stabilizer.",
        "jetpack",
      ],
      [
        "Reflec Shadow-Cloak",
        "Bends dim light to grant high evasion in firefights.",
        "cloak",
      ],
      [
        "Crimson Dawn Mantle",
        "High-collar armored cape worn by syndicate enforcers.",
        "cloak",
      ],
      [
        "Krayt-Scale Gunbelt",
        "Indestructible hide holster rig that radiates outlaw prestige.",
        "belt",
      ],
    ],
  ],
  // Beskar / Triumphant
  [
    [
      [
        "The Rim-Breaker",
        "Pure Beskar-barreled hand cannon that fires superheated crimson bolts.",
        "pistol",
      ],
      [
        "Sovereign's Judgment",
        "Mastercrafted twin-cell carbine forged in the depths of Mandalore.",
        "carbine",
      ],
      [
        "Ghost of Nar Shaddaa",
        "Legendary silent blaster pistol with an impossible crit rate.",
        "pistol",
      ],
      [
        "Dune-Sea Executioner",
        "Long-range outlaw rifle wrapped in ancient Tusken bindings.",
        "sniper",
      ],
    ],
    [
      [
        "Void-Tear Disruptor",
        "Experimental shield-annihilator that turns droids to ash.",
        "sniper",
      ],
      [
        "Star-Forge Ion Lance",
        "Emits a blinding beam of concentrated electromagnetic fury.",
        "ion",
      ],
      [
        "The Blackout Protocol",
        "Slicer-built arc cannon that shuts down entire sectors.",
        "arc",
      ],
      [
        "Chiss Apex Charric",
        "Pinnacle Unknown Regions weapon that shatters shields and bone.",
        "sniper",
      ],
    ],
    [
      [
        "Sun-Crusher Micro-Pod",
        "Fires miniature plasma-core warheads.",
        "launcher",
      ],
      [
        "Mandalore's Wrath",
        "Heavy Beskar-plated rotary cannon with zero recoil.",
        "repeater",
      ],
      [
        "The Leviathan's Roar",
        "Shoulder-mounted anti-walker siege cannon.",
        "launcher",
      ],
      [
        "Baradium Nova Sphere",
        "Mythic-grade thermal detonator capable of leveling a bunker.",
        "detonator",
      ],
    ],
    [
      [
        "Pure Beskar Cuirass",
        "Forged from solid Mandalorian iron; shrugs off blaster fire.",
        "plate",
      ],
      [
        "Apex Syndicate Exosuit",
        "Powered underworld combat rig with micro-shield emitters.",
        "plate",
      ],
      [
        "Krayt-Bone Juggernaut Plate",
        "Carved from an ancient greater Krayt Dragon.",
        "plate",
      ],
      [
        "Phantom of Level 1313",
        "Prototype stealth-weave armor from the deepest Coruscant vaults.",
        "jacket",
      ],
    ],
    [
      [
        "The Armorer's Visor",
        "Gleaming Beskar helmet with golden geometric filigree.",
        "tvisor",
      ],
      [
        "Crown of the Outer Rim",
        "Legendary bounty hunter helm with crimson targeting optics.",
        "tvisor",
      ],
      [
        "IG-Zero Hunter Core",
        "Repurposed neural-link combat visor from an undefeated droid.",
        "visor",
      ],
      [
        "Abyssal Maw Rebreather",
        "Deep-space combat helm built to survive the edge of black holes.",
        "mask",
      ],
    ],
    [
      [
        "Beskar-Weave Sovereign Cloak",
        "Woven with microscopic iron filaments; virtually indestructible.",
        "cloak",
      ],
      [
        "Apex Thruster Wings",
        "Prototype high-output flight rig with tactical evade boosters.",
        "jetpack",
      ],
      [
        "Mantle of the Twin Suns",
        "Scorched desert cape worn by legends of the Dune Sea.",
        "cloak",
      ],
      [
        "The Syndicate Master-Rig",
        "Ultimate outlaw bandolier lined with Beskar clasps.",
        "belt",
      ],
    ],
  ],
];

const exclusive = (
  tag: Tag,
  slot: number,
  [name, flavorText, archetype]: Row,
  signature: Signature,
  faction?: number,
): CatalogItem => ({
  name,
  flavorText,
  archetype,
  slot,
  rarity: 4,
  minLevel: tag === "ENDGAME" ? maxLevel : factionRedLevel,
  tag,
  faction,
  signature,
});
// Never decoded: Rank 10 Quartermasters only.
export const factionItems = [
  exclusive(
    "FACTION",
    3,
    ["Nal Hutta Siege-Plate", "Massive gilded heavy armor.", "plate"],
    {
      stats: [
        ["HP", 3],
        ["Defense", 3],
        ["Credits", 3],
      ],
    },
    0,
  ),
  exclusive(
    "FACTION",
    2,
    [
      "Cartel Enforcer's Mortar",
      "Brutal baradium launcher built for turf wars.",
      "launcher",
    ],
    { stats: [["Attack", 3]] },
    0,
  ),
  exclusive(
    "FACTION",
    5,
    ["Kessel Spice-Runner Cloak", "Scanner-proof cape.", "cloak"],
    { stats: [], lp: 3, drop: 3 },
    1,
  ),
  exclusive(
    "FACTION",
    4,
    [
      "Oba Diah Phase-Visor",
      "Sleek amber-visored syndicate commander helm.",
      "tvisor",
    ],
    { stats: [["Defense", 6]] },
    1,
  ),
  exclusive(
    "FACTION",
    1,
    ["Falleen Arc-Disruptor", "High-crit shield-shredder.", "arc"],
    {
      stats: [
        ["XP", 3],
        ["Crit", 2],
      ],
    },
    2,
  ),
  exclusive(
    "FACTION",
    0,
    [
      "Vigo's Crimson Sidearm",
      "Engraved obsidian blaster reserved for inner-circle elites.",
      "pistol",
    ],
    { stats: [["Attack", 3]] },
    2,
  ),
];
// Never decoded: Level 99 drops in Coruscant 1313 and The Maw only.
export const endgameItems = [
  exclusive(
    "ENDGAME",
    0,
    [
      "1313 Underworld Repeater",
      "The deadliest rapid-fire blaster ever forged in the lower levels.",
      "repeater",
    ],
    { stats: [["Attack", 3]] },
  ),
  exclusive(
    "ENDGAME",
    1,
    [
      "Singularity Ion-Ripper",
      "Harnesses Maw gravitational distortion to erase enemy shields.",
      "ion",
    ],
    { stats: [["Attack", 3]] },
  ),
  exclusive(
    "ENDGAME",
    2,
    [
      "Orbital Strike Beacon",
      "Calls down a localized micro-barrage on World Bosses.",
      "detonator",
    ],
    { stats: [["Attack", 3]] },
  ),
  exclusive(
    "ENDGAME",
    3,
    [
      "Beskar-Zero Sovereign Plate",
      "The ultimate defensive masterpiece of the Outer Rim.",
      "plate",
    ],
    { stats: [["HP", 6]] },
  ),
  exclusive(
    "ENDGAME",
    4,
    [
      "Event Horizon Visor",
      "Predicts enemy Heavy Strikes milliseconds before they fire.",
      "tvisor",
    ],
    { stats: [["Evade", 2]] },
  ),
  exclusive(
    "ENDGAME",
    5,
    [
      "Shroud of the Voidrunner",
      "Legendary endgame mantle granting unmatched evasion and loot luck.",
      "cloak",
    ],
    { stats: [["Evade", 2]], drop: 3 },
  ),
];
export const openItems: CatalogItem[] = rows.flatMap((bySlot, rarity) =>
  bySlot.flatMap((list, slot) =>
    list.map(([name, flavorText, archetype]) => ({
      name,
      flavorText,
      archetype,
      rarity,
      slot,
      minLevel: gates[rarity],
    })),
  ),
);
export const lootCatalog = [...openItems, ...factionItems, ...endgameItems];
const byName = new Map(lootCatalog.map((item) => [item.name, item]));
export const catalogItem = (name: string) => byName.get(name);
export function pick(rarity: number, slot: number, random = Math.random) {
  const pool = rows[rarity][slot];
  return pool[Math.floor(random() * pool.length)][0];
}

// Gear outside the catalog: shop stock, Level 99 sets, Syndicate stock and
// anything earned before the catalog existed.
const legacy: Record<string, Archetype> = {
  "Training Blaster": "pistol",
  "Scrap Pistol": "pistol",
  "Guild Helmet": "tvisor",
  "Pyke Disruptor": "ion",
  "Bounty Hunter Armor": "jacket",
  "Enforcer Armor": "plate",
  "Smuggler Armor": "jacket",
  "Cartel Siege Rocket": "launcher",
  "Palace Breaker": "repeater",
  "Midnight Ion Lance": "arc",
  "Vigo Disruptor": "sniper",
  "Regent's Verdict": "pistol",
  "Level 1313 Arbiter": "sniper",
  "Undercity Reckoning": "blade",
  "Crown of the Undercity": "tvisor",
  "Tidal Lance": "carbine",
  "Accretion Rifle": "ion",
  "Riftwatcher Helm": "tvisor",
};
const slotIcon: Archetype[] = [
  "carbine",
  "ion",
  "detonator",
  "plate",
  "visor",
  "cloak",
];
const legacyFaction = new Set([
  "Cartel Siege Rocket",
  "Vaultkeeper Plate",
  "Palace Breaker",
  "Spice Runner Cloak",
  "Eclipse Ion Rifle",
  "Vigo Disruptor",
  "Midnight Ion Lance",
]);
export function iconOf(g: {
  name: string;
  slot: number;
  tier: number;
  set?: number;
}): { kind: Archetype; tier: number; tag?: Tag } {
  const item = catalogItem(g.name);
  return {
    kind: item?.archetype ?? legacy[g.name] ?? slotIcon[g.slot],
    tier: g.tier,
    tag:
      g.set !== undefined
        ? "ENDGAME"
        : (item?.tag ?? (legacyFaction.has(g.name) ? "FACTION" : undefined)),
  };
}
