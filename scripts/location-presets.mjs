/**
 * Verified 3D location presets for DynamicStoryShort.
 * All character slots maintain >= 2.8 world-unit spacing to prevent clipping.
 * All interior camera presets are pre-verified inside ROOM_CAMERA_BOUNDS.
 */

const BASE_LOCATION_PRESETS = {
  RobloxTown: {
    id: 'RobloxTown',
    label: 'Suburban Roblox Town Street (Exterior)',
    isInterior: false,
    slots: {
      center: {pos: [0, 0.02, 0.2], rotY: 0.1},
      left: {pos: [-3.0, 0.02, -1.2], rotY: 0.55},
      right: {pos: [3.0, 0.02, -1.2], rotY: -0.55},
      back: {pos: [0.5, 0.18, -5.2], rotY: 0.0},
    },
    bgSlots: [
      {pos: [-6.4, 0.02, -2.0], rotY: 0.5, pose: 'crossedArms', face: 'neutral'},
      {pos: [6.4, 0.02, -2.2], rotY: -0.6, pose: 'talk', face: 'happy'},
      {pos: [-4.6, 0.18, -6.4], rotY: 0.3, pose: 'idle', face: 'closedSmile'},
      {pos: [5.2, 0.18, -6.2], rotY: -0.3, pose: 'wave', face: 'happy'},
    ],
    cameras: {
      establishingWide: {
        start: {pos: [0.8, 4.4, 7.8], lookAt: [0, 2.0, -2.0], fov: 56},
        end: {pos: [-0.8, 4.1, 7.2], lookAt: [0, 2.0, -2.0], fov: 54},
      },
      centerMedium: {
        start: {pos: [1.3, 3.2, 5.8], lookAt: [0, 2.2, 0.2], fov: 50},
        end: {pos: [-0.9, 3.1, 5.4], lookAt: [0, 2.2, 0.2], fov: 49},
      },
      leftMedium: {
        start: {pos: [-0.8, 3.1, 4.4], lookAt: [-3.0, 2.2, -1.2], fov: 48},
        end: {pos: [-1.4, 3.0, 4.0], lookAt: [-3.0, 2.2, -1.2], fov: 47},
      },
      rightMedium: {
        start: {pos: [0.8, 3.1, 4.4], lookAt: [3.0, 2.2, -1.2], fov: 48},
        end: {pos: [1.4, 3.0, 4.0], lookAt: [3.0, 2.2, -1.2], fov: 47},
      },
    },
  },

  SchoolExterior: {
    id: 'SchoolExterior',
    label: 'Oakwood High School Courtyard (Exterior)',
    isInterior: false,
    slots: {
      center: {pos: [0, 0.02, 1.5], rotY: 0.08},
      left: {pos: [-3.1, 0.02, 0.2], rotY: 0.6},
      right: {pos: [3.1, 0.02, 0.2], rotY: -0.6},
      back: {pos: [0, 0.02, -3.5], rotY: 0.0},
    },
    bgSlots: [
      {pos: [-6.5, 0.02, -1.5], rotY: 0.5, pose: 'talk', face: 'happy'},
      {pos: [6.5, 0.02, -1.2], rotY: -0.5, pose: 'crossedArms', face: 'hmph'},
      {pos: [-4.5, 0.02, -5.0], rotY: 0.2, pose: 'idle', face: 'neutral'},
      {pos: [4.8, 0.02, -5.0], rotY: -0.2, pose: 'wave', face: 'closedSmile'},
    ],
    cameras: {
      establishingWide: {
        start: {pos: [1.0, 4.2, 9.2], lookAt: [0, 2.2, -1.5], fov: 56},
        end: {pos: [-1.0, 4.0, 8.6], lookAt: [0, 2.2, -1.5], fov: 54},
      },
      centerMedium: {
        start: {pos: [1.2, 3.1, 6.8], lookAt: [0, 2.2, 1.5], fov: 50},
        end: {pos: [-1.0, 3.0, 6.4], lookAt: [0, 2.2, 1.5], fov: 49},
      },
      leftMedium: {
        start: {pos: [-0.6, 3.0, 5.5], lookAt: [-3.1, 2.2, 0.2], fov: 48},
        end: {pos: [-1.2, 2.9, 5.0], lookAt: [-3.1, 2.2, 0.2], fov: 47},
      },
      rightMedium: {
        start: {pos: [0.6, 3.0, 5.5], lookAt: [3.1, 2.2, 0.2], fov: 48},
        end: {pos: [1.2, 2.9, 5.0], lookAt: [3.1, 2.2, 0.2], fov: 47},
      },
    },
  },

  SchoolHallway: {
    id: 'SchoolHallway',
    label: 'High School Locker Hallway (Interior)',
    isInterior: true,
    boundsKey: 'SchoolHallway',
    slots: {
      center: {pos: [0, 0, -2.0], rotY: 0.05},
      left: {pos: [-2.7, 0, -4.2], rotY: 0.55},
      right: {pos: [2.7, 0, -4.2], rotY: -0.55},
      back: {pos: [0, 0, -9.0], rotY: 0.0},
    },
    bgSlots: [
      {pos: [-2.8, 0, -10.5], rotY: 0.4, pose: 'talk', face: 'neutral'},
      {pos: [2.8, 0, -11.5], rotY: -0.4, pose: 'crossedArms', face: 'hmph'},
      {pos: [-2.6, 0, -16.5], rotY: 0.2, pose: 'idle', face: 'happy'},
      {pos: [2.4, 0, -17.5], rotY: -0.2, pose: 'wave', face: 'closedSmile'},
    ],
    cameras: {
      establishingWide: {
        start: {pos: [0.6, 3.4, 6.2], lookAt: [0, 2.1, -4.5], fov: 56},
        end: {pos: [-0.6, 3.3, 5.4], lookAt: [0, 2.1, -4.5], fov: 54},
      },
      centerMedium: {
        start: {pos: [1.1, 2.8, 3.6], lookAt: [0, 2.1, -2.0], fov: 50},
        end: {pos: [-0.9, 2.7, 3.2], lookAt: [0, 2.1, -2.0], fov: 49},
      },
      leftMedium: {
        start: {pos: [-0.4, 2.8, 1.8], lookAt: [-2.7, 2.1, -4.2], fov: 48},
        end: {pos: [-0.9, 2.7, 1.4], lookAt: [-2.7, 2.1, -4.2], fov: 47},
      },
      rightMedium: {
        start: {pos: [0.4, 2.8, 1.8], lookAt: [2.7, 2.1, -4.2], fov: 48},
        end: {pos: [0.9, 2.7, 1.4], lookAt: [2.7, 2.1, -4.2], fov: 47},
      },
    },
  },

  SchoolClassroom: {
    id: 'SchoolClassroom',
    label: 'School Classroom with Smartboard (Interior)',
    isInterior: true,
    boundsKey: 'SchoolClassroom',
    slots: {
      center: {pos: [0, 0, -3.5], rotY: 0.05},
      left: {pos: [-3.2, 0, -2.2], rotY: 0.45},
      right: {pos: [3.2, 0, -2.2], rotY: -0.45},
      back: {pos: [0, 0, -6.5], rotY: 0.0},
    },
    bgSlots: [
      {pos: [-5.8, 0, 2.2], rotY: 0.2, pose: 'sit', face: 'neutral'},
      {pos: [5.8, 0, 2.2], rotY: -0.2, pose: 'sit', face: 'ohMy'},
      {pos: [-5.8, 0, 5.8], rotY: 0.1, pose: 'sit', face: 'happy'},
      {pos: [5.8, 0, 5.8], rotY: -0.1, pose: 'sit', face: 'closedSmile'},
    ],
    cameras: {
      establishingWide: {
        start: {pos: [1.2, 3.8, 7.6], lookAt: [0, 2.2, -3.5], fov: 56},
        end: {pos: [-1.2, 3.6, 7.0], lookAt: [0, 2.2, -3.5], fov: 54},
      },
      centerMedium: {
        start: {pos: [1.4, 3.0, 2.8], lookAt: [0, 2.2, -3.5], fov: 50},
        end: {pos: [-1.0, 2.9, 2.4], lookAt: [0, 2.2, -3.5], fov: 49},
      },
      leftMedium: {
        start: {pos: [-0.8, 2.9, 3.4], lookAt: [-3.2, 2.1, -2.2], fov: 48},
        end: {pos: [-1.4, 2.8, 3.0], lookAt: [-3.2, 2.1, -2.2], fov: 47},
      },
      rightMedium: {
        start: {pos: [0.8, 2.9, 3.4], lookAt: [3.2, 2.1, -2.2], fov: 48},
        end: {pos: [1.4, 2.8, 3.0], lookAt: [3.2, 2.1, -2.2], fov: 47},
      },
    },
  },

  DanielBedroom: {
    id: 'DanielBedroom',
    label: 'Teen Bedroom at Night (Interior)',
    isInterior: true,
    boundsKey: 'DanielBedroom',
    slots: {
      center: {pos: [0, 0, -1.2], rotY: 0.08},
      left: {pos: [-2.8, 0, -2.6], rotY: 0.55},
      right: {pos: [2.8, 0, -2.6], rotY: -0.55},
      back: {pos: [0.4, 0, -5.0], rotY: 0.0},
    },
    bgSlots: [
      {pos: [-4.6, 0, -5.8], rotY: 0.4, pose: 'crossedArms', face: 'neutral'},
      {pos: [4.6, 0, -5.8], rotY: -0.5, pose: 'idle', face: 'hmph'},
      {pos: [4.2, 0, 1.8], rotY: -2.2, pose: 'shocked', face: 'ohMy'},
    ],
    cameras: {
      establishingWide: {
        start: {pos: [0.8, 3.4, 6.4], lookAt: [0, 2.1, -2.0], fov: 56},
        end: {pos: [-0.8, 3.3, 6.0], lookAt: [0, 2.1, -2.0], fov: 54},
      },
      centerMedium: {
        start: {pos: [1.2, 2.8, 4.4], lookAt: [0, 2.1, -1.2], fov: 50},
        end: {pos: [-1.0, 2.8, 4.0], lookAt: [0, 2.1, -1.2], fov: 49},
      },
      leftMedium: {
        start: {pos: [-0.4, 2.7, 3.0], lookAt: [-2.8, 2.0, -2.6], fov: 48},
        end: {pos: [-0.9, 2.7, 2.6], lookAt: [-2.8, 2.0, -2.6], fov: 47},
      },
      rightMedium: {
        start: {pos: [0.4, 2.7, 3.0], lookAt: [2.8, 2.0, -2.6], fov: 48},
        end: {pos: [0.9, 2.7, 2.6], lookAt: [2.8, 2.0, -2.6], fov: 47},
      },
    },
  },

  MansionInterior: {
    id: 'MansionInterior',
    label: 'Luxury Mansion Grand Hall (Interior)',
    isInterior: true,
    boundsKey: 'MansionInterior',
    slots: {
      center: {pos: [0, 0, 0.5], rotY: 0.06},
      left: {pos: [-3.2, 0, -1.5], rotY: 0.5},
      right: {pos: [3.2, 0, -1.5], rotY: -0.5},
      back: {pos: [0, 0, -5.2], rotY: 0.0},
    },
    bgSlots: [
      {pos: [-6.5, 0, -4.5], rotY: 0.6, pose: 'crossedArms', face: 'neutral'},
      {pos: [6.5, 0, -4.5], rotY: -0.6, pose: 'idle', face: 'hmph'},
      {pos: [-6.8, 0, 2.0], rotY: 1.1, pose: 'talk', face: 'happy'},
      {pos: [6.8, 0, 2.0], rotY: -1.1, pose: 'wave', face: 'closedSmile'},
    ],
    cameras: {
      establishingWide: {
        start: {pos: [1.2, 4.0, 7.6], lookAt: [0, 2.2, -1.5], fov: 56},
        end: {pos: [-1.2, 3.8, 7.2], lookAt: [0, 2.2, -1.5], fov: 54},
      },
      centerMedium: {
        start: {pos: [1.2, 3.0, 5.8], lookAt: [0, 2.1, 0.5], fov: 50},
        end: {pos: [-1.0, 2.9, 5.4], lookAt: [0, 2.1, 0.5], fov: 49},
      },
      leftMedium: {
        start: {pos: [-0.8, 2.9, 4.0], lookAt: [-3.2, 2.1, -1.5], fov: 48},
        end: {pos: [-1.4, 2.8, 3.6], lookAt: [-3.2, 2.1, -1.5], fov: 47},
      },
      rightMedium: {
        start: {pos: [0.8, 2.9, 4.0], lookAt: [3.2, 2.1, -1.5], fov: 48},
        end: {pos: [1.4, 2.8, 3.6], lookAt: [3.2, 2.1, -1.5], fov: 47},
      },
    },
  },

  VIPLounge: {
    id: 'VIPLounge',
    label: 'Neon VIP Arcade & Party Lounge (Interior)',
    isInterior: true,
    boundsKey: 'VIPLounge',
    slots: {
      center: {pos: [0, 0, 0.2], rotY: 0.08},
      left: {pos: [-3.0, 0, -1.8], rotY: 0.5},
      right: {pos: [3.0, 0, -1.8], rotY: -0.5},
      back: {pos: [0, 0, -5.2], rotY: 0.0},
    },
    bgSlots: [
      {pos: [-6.5, 0, -3.5], rotY: 0.6, pose: 'wave', face: 'happy'},
      {pos: [6.5, 0, -3.5], rotY: -0.6, pose: 'laugh', face: 'bigSmile'},
      {pos: [-6.2, 0, 2.4], rotY: 1.0, pose: 'crossedArms', face: 'smug'},
      {pos: [6.2, 0, 2.4], rotY: -1.0, pose: 'idle', face: 'closedSmile'},
    ],
    cameras: {
      establishingWide: {
        start: {pos: [1.0, 3.8, 7.6], lookAt: [0, 2.1, -1.5], fov: 56},
        end: {pos: [-1.0, 3.6, 7.0], lookAt: [0, 2.1, -1.5], fov: 54},
      },
      centerMedium: {
        start: {pos: [1.2, 3.0, 5.6], lookAt: [0, 2.1, 0.2], fov: 50},
        end: {pos: [-1.0, 2.9, 5.2], lookAt: [0, 2.1, 0.2], fov: 49},
      },
      leftMedium: {
        start: {pos: [-0.8, 2.9, 3.8], lookAt: [-3.0, 2.1, -1.8], fov: 48},
        end: {pos: [-1.4, 2.8, 3.4], lookAt: [-3.0, 2.1, -1.8], fov: 47},
      },
      rightMedium: {
        start: {pos: [0.8, 2.9, 3.8], lookAt: [3.0, 2.1, -1.8], fov: 48},
        end: {pos: [1.4, 2.8, 3.4], lookAt: [3.0, 2.1, -1.8], fov: 47},
      },
    },
  },

  MayorsVault: {
    id: 'MayorsVault',
    label: 'Secret Gold Vault (Interior)',
    isInterior: true,
    boundsKey: 'MayorsVault',
    slots: {
      center: {pos: [0, 0, 0.2], rotY: 0.05},
      left: {pos: [-3.2, 0, -1.8], rotY: 0.55},
      right: {pos: [3.2, 0, -1.8], rotY: -0.55},
      back: {pos: [0, 0, -5.2], rotY: 0.0},
    },
    bgSlots: [
      {pos: [-6.4, 0, -3.5], rotY: 0.5, pose: 'crossedArms', face: 'neutral'},
      {pos: [6.4, 0, -3.5], rotY: -0.5, pose: 'crossedArms', face: 'hmph'},
      {pos: [-6.2, 0, 2.8], rotY: 0.9, pose: 'shocked', face: 'woah'},
    ],
    cameras: {
      establishingWide: {
        start: {pos: [1.0, 3.9, 8.2], lookAt: [0, 2.2, -1.5], fov: 56},
        end: {pos: [-1.0, 3.7, 7.6], lookAt: [0, 2.2, -1.5], fov: 54},
      },
      centerMedium: {
        start: {pos: [1.2, 3.0, 5.8], lookAt: [0, 2.1, 0.2], fov: 50},
        end: {pos: [-1.0, 2.9, 5.4], lookAt: [0, 2.1, 0.2], fov: 49},
      },
      leftMedium: {
        start: {pos: [-0.8, 2.9, 3.8], lookAt: [-3.2, 2.1, -1.8], fov: 48},
        end: {pos: [-1.4, 2.8, 3.4], lookAt: [-3.2, 2.1, -1.8], fov: 47},
      },
      rightMedium: {
        start: {pos: [0.8, 2.9, 3.8], lookAt: [3.2, 2.1, -1.8], fov: 48},
        end: {pos: [1.4, 2.8, 3.4], lookAt: [3.2, 2.1, -1.8], fov: 47},
      },
    },
  },

  CelestialSanctuary: {
    id: 'CelestialSanctuary',
    label: 'Floating Celestial Marble Sanctuary (Exterior)',
    isInterior: false,
    slots: {
      center: {pos: [0, 0.05, 0.4], rotY: 0.06},
      left: {pos: [-3.2, 0.05, -1.4], rotY: 0.55},
      right: {pos: [3.2, 0.05, -1.4], rotY: -0.55},
      back: {pos: [0, 0.05, -5.2], rotY: 0.0},
    },
    bgSlots: [
      {pos: [-6.4, 0.05, -2.5], rotY: 0.5, pose: 'crossedArms', face: 'calmSmile'},
      {pos: [6.4, 0.05, -2.5], rotY: -0.5, pose: 'idle', face: 'neutral'},
      {pos: [-5.0, 0.05, -6.2], rotY: 0.3, pose: 'think', face: 'hmph'},
      {pos: [5.0, 0.05, -6.2], rotY: -0.3, pose: 'wave', face: 'happy'},
    ],
    cameras: {
      establishingWide: {
        start: {pos: [1.2, 4.4, 9.0], lookAt: [0, 2.3, -1.8], fov: 56},
        end: {pos: [-1.2, 4.2, 8.4], lookAt: [0, 2.3, -1.8], fov: 54},
      },
      centerMedium: {
        start: {pos: [1.2, 3.1, 6.0], lookAt: [0, 2.2, 0.4], fov: 50},
        end: {pos: [-1.0, 3.0, 5.6], lookAt: [0, 2.2, 0.4], fov: 49},
      },
      leftMedium: {
        start: {pos: [-0.8, 3.0, 4.2], lookAt: [-3.2, 2.2, -1.4], fov: 48},
        end: {pos: [-1.4, 2.9, 3.8], lookAt: [-3.2, 2.2, -1.4], fov: 47},
      },
      rightMedium: {
        start: {pos: [0.8, 3.0, 4.2], lookAt: [3.2, 2.2, -1.4], fov: 48},
        end: {pos: [1.4, 2.9, 3.8], lookAt: [3.2, 2.2, -1.4], fov: 47},
      },
    },
  },

  CrystalAbyss: {
    id: 'CrystalAbyss',
    label: 'Obsidian Crystal Abyss Cavern (Interior)',
    isInterior: true,
    boundsKey: 'CrystalAbyss',
    slots: {
      center: {pos: [0, 0.02, 0.4], rotY: 0.08},
      left: {pos: [-3.2, 0.02, -1.5], rotY: 0.52},
      right: {pos: [3.2, 0.02, -1.5], rotY: -0.52},
      back: {pos: [0, 0.02, -5.6], rotY: 0.0},
    },
    bgSlots: [
      {pos: [-6.6, 0.02, -3.5], rotY: 0.5, pose: 'crossedArms', face: 'scared'},
      {pos: [6.6, 0.02, -3.5], rotY: -0.5, pose: 'idle', face: 'ohMy'},
      {pos: [-5.8, 0.02, 3.2], rotY: 0.9, pose: 'shocked', face: 'woah'},
      {pos: [5.8, 0.02, 3.2], rotY: -0.9, pose: 'think', face: 'confused'},
    ],
    cameras: {
      establishingWide: {
        start: {pos: [1.2, 4.1, 8.6], lookAt: [0, 2.2, -2.0], fov: 56},
        end: {pos: [-1.2, 3.9, 8.0], lookAt: [0, 2.2, -2.0], fov: 54},
      },
      centerMedium: {
        start: {pos: [1.3, 3.0, 5.8], lookAt: [0, 2.1, 0.4], fov: 50},
        end: {pos: [-1.0, 2.9, 5.4], lookAt: [0, 2.1, 0.4], fov: 49},
      },
      leftMedium: {
        start: {pos: [-0.8, 2.9, 4.0], lookAt: [-3.2, 2.1, -1.5], fov: 48},
        end: {pos: [-1.4, 2.8, 3.6], lookAt: [-3.2, 2.1, -1.5], fov: 47},
      },
      rightMedium: {
        start: {pos: [0.8, 2.9, 4.0], lookAt: [3.2, 2.1, -1.5], fov: 48},
        end: {pos: [1.4, 2.8, 3.6], lookAt: [3.2, 2.1, -1.5], fov: 47},
      },
    },
  },

  SCPContainmentLab: {
    id: 'SCPContainmentLab',
    label: 'High-Security SCP Containment Lab (Interior)',
    isInterior: true,
    boundsKey: 'SCPContainmentLab',
    slots: {
      center: {pos: [0, 0.02, 0.4], rotY: 0.06},
      left: {pos: [-3.1, 0.02, -1.4], rotY: 0.55},
      right: {pos: [3.1, 0.02, -1.4], rotY: -0.55},
      back: {pos: [0, 0.02, -5.0], rotY: 0.0},
    },
    bgSlots: [
      {pos: [-6.4, 0.02, -3.2], rotY: 0.6, pose: 'crossedArms', face: 'neutral'},
      {pos: [6.4, 0.02, -3.2], rotY: -0.6, pose: 'talk', face: 'hmph'},
      {pos: [-6.0, 0.02, 3.0], rotY: 1.0, pose: 'shocked', face: 'ohMy'},
      {pos: [6.0, 0.02, 3.0], rotY: -1.0, pose: 'idle', face: 'scared'},
    ],
    cameras: {
      establishingWide: {
        start: {pos: [1.0, 3.9, 8.2], lookAt: [0, 2.2, -1.8], fov: 56},
        end: {pos: [-1.0, 3.7, 7.6], lookAt: [0, 2.2, -1.8], fov: 54},
      },
      centerMedium: {
        start: {pos: [1.2, 3.0, 5.8], lookAt: [0, 2.1, 0.4], fov: 50},
        end: {pos: [-1.0, 2.9, 5.4], lookAt: [0, 2.1, 0.4], fov: 49},
      },
      leftMedium: {
        start: {pos: [-0.8, 2.9, 3.8], lookAt: [-3.1, 2.1, -1.4], fov: 48},
        end: {pos: [-1.4, 2.8, 3.4], lookAt: [-3.1, 2.1, -1.4], fov: 47},
      },
      rightMedium: {
        start: {pos: [0.8, 2.9, 3.8], lookAt: [3.1, 2.1, -1.4], fov: 48},
        end: {pos: [1.4, 2.8, 3.4], lookAt: [3.1, 2.1, -1.4], fov: 47},
      },
    },
  },

  CyberNeonArena: {
    id: 'CyberNeonArena',
    label: 'Cyberpunk Neon Rooftop Arena (Exterior)',
    isInterior: false,
    slots: {
      center: {pos: [0, 0.02, 0.4], rotY: 0.08},
      left: {pos: [-3.2, 0.02, -1.4], rotY: 0.55},
      right: {pos: [3.2, 0.02, -1.4], rotY: -0.55},
      back: {pos: [0, 0.02, -5.2], rotY: 0.0},
    },
    bgSlots: [
      {pos: [-6.5, 0.02, -2.6], rotY: 0.6, pose: 'crossedArms', face: 'smug'},
      {pos: [6.5, 0.02, -2.6], rotY: -0.6, pose: 'talk', face: 'neutral'},
      {pos: [-5.6, 0.02, 3.2], rotY: 0.9, pose: 'wave', face: 'happy'},
      {pos: [5.6, 0.02, 3.2], rotY: -0.9, pose: 'idle', face: 'hmph'},
    ],
    cameras: {
      establishingWide: {
        start: {pos: [1.2, 4.3, 8.8], lookAt: [0, 2.2, -1.8], fov: 56},
        end: {pos: [-1.2, 4.1, 8.2], lookAt: [0, 2.2, -1.8], fov: 54},
      },
      centerMedium: {
        start: {pos: [1.2, 3.1, 6.0], lookAt: [0, 2.2, 0.4], fov: 50},
        end: {pos: [-1.0, 3.0, 5.6], lookAt: [0, 2.2, 0.4], fov: 49},
      },
      leftMedium: {
        start: {pos: [-0.8, 3.0, 4.2], lookAt: [-3.2, 2.2, -1.4], fov: 48},
        end: {pos: [-1.4, 2.9, 3.8], lookAt: [-3.2, 2.2, -1.4], fov: 47},
      },
      rightMedium: {
        start: {pos: [0.8, 3.0, 4.2], lookAt: [3.2, 2.2, -1.4], fov: 48},
        end: {pos: [1.4, 2.9, 3.8], lookAt: [3.2, 2.2, -1.4], fov: 47},
      },
    },
  },

  ShadowForest: {
    id: 'ShadowForest',
    label: 'Runic Shadow Forest Clearing (Exterior)',
    isInterior: false,
    slots: {
      center: {pos: [0, 0.02, 0.4], rotY: 0.08},
      left: {pos: [-3.1, 0.02, -1.4], rotY: 0.55},
      right: {pos: [3.1, 0.02, -1.4], rotY: -0.55},
      back: {pos: [0, 0.02, -5.0], rotY: 0.0},
    },
    bgSlots: [
      {pos: [-6.4, 0.02, -2.0], rotY: 0.5, pose: 'scared', face: 'ohMy'},
      {pos: [6.4, 0.02, -2.0], rotY: -0.5, pose: 'crossedArms', face: 'neutral'},
      {pos: [-5.2, 0.02, 3.4], rotY: 0.8, pose: 'think', face: 'confused'},
      {pos: [5.2, 0.02, 3.4], rotY: -0.8, pose: 'idle', face: 'hmph'},
    ],
    cameras: {
      establishingWide: {
        start: {pos: [1.2, 4.2, 8.6], lookAt: [0, 2.2, -1.8], fov: 56},
        end: {pos: [-1.2, 4.0, 8.0], lookAt: [0, 2.2, -1.8], fov: 54},
      },
      centerMedium: {
        start: {pos: [1.2, 3.1, 5.8], lookAt: [0, 2.2, 0.4], fov: 50},
        end: {pos: [-1.0, 3.0, 5.4], lookAt: [0, 2.2, 0.4], fov: 49},
      },
      leftMedium: {
        start: {pos: [-0.8, 3.0, 4.0], lookAt: [-3.1, 2.2, -1.4], fov: 48},
        end: {pos: [-1.4, 2.9, 3.6], lookAt: [-3.1, 2.2, -1.4], fov: 47},
      },
      rightMedium: {
        start: {pos: [0.8, 3.0, 4.0], lookAt: [3.1, 2.2, -1.4], fov: 48},
        end: {pos: [1.4, 2.9, 3.6], lookAt: [3.1, 2.2, -1.4], fov: 47},
      },
    },
  },

  SchoolBasement: {
    id: 'SchoolBasement',
    label: 'Creepy School Basement (Interior)',
    isInterior: true,
    boundsKey: 'SchoolBasement',
    slots: {
      center: {pos: [0, 0.02, 0.2], rotY: 0.06},
      left: {pos: [-3.0, 0.02, -1.6], rotY: 0.55},
      right: {pos: [3.0, 0.02, -1.6], rotY: -0.55},
      back: {pos: [0, 0.02, -5.2], rotY: 0.0},
    },
    bgSlots: [
      {pos: [-6.2, 0.02, -3.5], rotY: 0.5, pose: 'scared', face: 'ohMy'},
      {pos: [6.2, 0.02, -3.5], rotY: -0.5, pose: 'crossedArms', face: 'neutral'},
      {pos: [-5.8, 0.02, 2.8], rotY: 0.9, pose: 'idle', face: 'hmph'},
    ],
    cameras: {
      establishingWide: {
        start: {pos: [1.0, 3.8, 7.8], lookAt: [0, 2.1, -1.6], fov: 56},
        end: {pos: [-1.0, 3.6, 7.2], lookAt: [0, 2.1, -1.6], fov: 54},
      },
      centerMedium: {
        start: {pos: [1.2, 2.9, 5.6], lookAt: [0, 2.1, 0.2], fov: 50},
        end: {pos: [-1.0, 2.8, 5.2], lookAt: [0, 2.1, 0.2], fov: 49},
      },
      leftMedium: {
        start: {pos: [-0.7, 2.9, 3.8], lookAt: [-3.0, 2.1, -1.6], fov: 48},
        end: {pos: [-1.3, 2.8, 3.4], lookAt: [-3.0, 2.1, -1.6], fov: 47},
      },
      rightMedium: {
        start: {pos: [0.7, 2.9, 3.8], lookAt: [3.0, 2.1, -1.6], fov: 48},
        end: {pos: [1.3, 2.8, 3.4], lookAt: [3.0, 2.1, -1.6], fov: 47},
      },
    },
  },

  BakeryInterior: {
    id: 'BakeryInterior',
    label: 'Cozy Midnight Bakery (Interior)',
    isInterior: true,
    boundsKey: 'BakeryInterior',
    slots: {
      center: {pos: [0, 0.02, 1.5], rotY: 0.08},
      left: {pos: [-3.0, 0.02, 0.0], rotY: 0.5},
      right: {pos: [3.0, 0.02, 0.0], rotY: -0.5},
      back: {pos: [0, 0.02, -3.5], rotY: 0.0},
    },
    bgSlots: [
      {pos: [-5.6, 0.02, -2.5], rotY: 0.4, pose: 'talk', face: 'happy'},
      {pos: [5.6, 0.02, -2.5], rotY: -0.4, pose: 'crossedArms', face: 'closedSmile'},
      {pos: [-5.4, 0.02, 4.5], rotY: 0.8, pose: 'wave', face: 'bigSmile'},
    ],
    cameras: {
      establishingWide: {
        start: {pos: [1.0, 3.8, 9.2], lookAt: [0, 2.1, 0.0], fov: 56},
        end: {pos: [-1.0, 3.6, 8.6], lookAt: [0, 2.1, 0.0], fov: 54},
      },
      centerMedium: {
        start: {pos: [1.2, 2.9, 6.8], lookAt: [0, 2.1, 1.5], fov: 50},
        end: {pos: [-1.0, 2.8, 6.4], lookAt: [0, 2.1, 1.5], fov: 49},
      },
      leftMedium: {
        start: {pos: [-0.7, 2.9, 5.2], lookAt: [-3.0, 2.1, 0.0], fov: 48},
        end: {pos: [-1.3, 2.8, 4.8], lookAt: [-3.0, 2.1, 0.0], fov: 47},
      },
      rightMedium: {
        start: {pos: [0.7, 2.9, 5.2], lookAt: [3.0, 2.1, 0.0], fov: 48},
        end: {pos: [1.3, 2.8, 4.8], lookAt: [3.0, 2.1, 0.0], fov: 47},
      },
    },
  },

  MansionNeighborhood: {
    id: 'MansionNeighborhood',
    label: 'Luxury Mansion Gates & Street (Exterior)',
    isInterior: false,
    slots: {
      center: {pos: [0, 0.02, 1.2], rotY: 0.08},
      left: {pos: [-3.1, 0.02, -0.4], rotY: 0.55},
      right: {pos: [3.1, 0.02, -0.4], rotY: -0.55},
      back: {pos: [0, 0.02, -4.5], rotY: 0.0},
    },
    bgSlots: [
      {pos: [-6.4, 0.02, -1.8], rotY: 0.5, pose: 'crossedArms', face: 'smug'},
      {pos: [6.4, 0.02, -1.8], rotY: -0.5, pose: 'talk', face: 'happy'},
      {pos: [-5.2, 0.02, 3.8], rotY: 0.8, pose: 'wave', face: 'closedSmile'},
    ],
    cameras: {
      establishingWide: {
        start: {pos: [1.1, 4.2, 9.0], lookAt: [0, 2.2, -1.2], fov: 56},
        end: {pos: [-1.1, 4.0, 8.4], lookAt: [0, 2.2, -1.2], fov: 54},
      },
      centerMedium: {
        start: {pos: [1.2, 3.1, 6.4], lookAt: [0, 2.2, 1.2], fov: 50},
        end: {pos: [-1.0, 3.0, 6.0], lookAt: [0, 2.2, 1.2], fov: 49},
      },
      leftMedium: {
        start: {pos: [-0.8, 3.0, 4.8], lookAt: [-3.1, 2.2, -0.4], fov: 48},
        end: {pos: [-1.4, 2.9, 4.4], lookAt: [-3.1, 2.2, -0.4], fov: 47},
      },
      rightMedium: {
        start: {pos: [0.8, 3.0, 4.8], lookAt: [3.1, 2.2, -0.4], fov: 48},
        end: {pos: [1.4, 2.9, 4.4], lookAt: [3.1, 2.2, -0.4], fov: 47},
      },
    },
  },

  SecretAuraFarm: {
    id: 'SecretAuraFarm',
    label: 'Secret Underground Aura Farm (Interior)',
    isInterior: true,
    boundsKey: 'SecretAuraFarm',
    slots: {
      center: {pos: [0, 0.02, 0.2], rotY: 0.08},
      left: {pos: [-3.1, 0.02, -1.6], rotY: 0.52},
      right: {pos: [3.1, 0.02, -1.6], rotY: -0.52},
      back: {pos: [0, 0.02, -5.2], rotY: 0.0},
    },
    bgSlots: [
      {pos: [-6.4, 0.02, -3.2], rotY: 0.5, pose: 'think', face: 'woah'},
      {pos: [6.4, 0.02, -3.2], rotY: -0.5, pose: 'crossedArms', face: 'smug'},
      {pos: [-6.0, 0.02, 2.8], rotY: 0.9, pose: 'idle', face: 'neutral'},
    ],
    cameras: {
      establishingWide: {
        start: {pos: [1.0, 3.9, 8.2], lookAt: [0, 2.2, -1.6], fov: 56},
        end: {pos: [-1.0, 3.7, 7.6], lookAt: [0, 2.2, -1.6], fov: 54},
      },
      centerMedium: {
        start: {pos: [1.2, 3.0, 5.8], lookAt: [0, 2.1, 0.2], fov: 50},
        end: {pos: [-1.0, 2.9, 5.4], lookAt: [0, 2.1, 0.2], fov: 49},
      },
      leftMedium: {
        start: {pos: [-0.8, 2.9, 3.8], lookAt: [-3.1, 2.1, -1.6], fov: 48},
        end: {pos: [-1.4, 2.8, 3.4], lookAt: [-3.1, 2.1, -1.6], fov: 47},
      },
      rightMedium: {
        start: {pos: [0.8, 2.9, 3.8], lookAt: [3.1, 2.1, -1.6], fov: 48},
        end: {pos: [1.4, 2.8, 3.4], lookAt: [3.1, 2.1, -1.6], fov: 47},
      },
    },
  },

  SecretSleepBunker: {
    id: 'SecretSleepBunker',
    label: 'Hidden Underground Bunker (Interior)',
    isInterior: true,
    boundsKey: 'SecretSleepBunker',
    slots: {
      center: {pos: [0, 0.02, 0.2], rotY: 0.08},
      left: {pos: [-3.1, 0.02, -1.6], rotY: 0.52},
      right: {pos: [3.1, 0.02, -1.6], rotY: -0.52},
      back: {pos: [0, 0.02, -5.2], rotY: 0.0},
    },
    bgSlots: [
      {pos: [-6.4, 0.02, -3.2], rotY: 0.5, pose: 'crossedArms', face: 'neutral'},
      {pos: [6.4, 0.02, -3.2], rotY: -0.5, pose: 'idle', face: 'hmph'},
      {pos: [-6.0, 0.02, 2.8], rotY: 0.9, pose: 'wave', face: 'happy'},
    ],
    cameras: {
      establishingWide: {
        start: {pos: [1.0, 3.9, 8.2], lookAt: [0, 2.2, -1.6], fov: 56},
        end: {pos: [-1.0, 3.7, 7.6], lookAt: [0, 2.2, -1.6], fov: 54},
      },
      centerMedium: {
        start: {pos: [1.2, 3.0, 5.8], lookAt: [0, 2.1, 0.2], fov: 50},
        end: {pos: [-1.0, 2.9, 5.4], lookAt: [0, 2.1, 0.2], fov: 49},
      },
      leftMedium: {
        start: {pos: [-0.8, 2.9, 3.8], lookAt: [-3.1, 2.1, -1.6], fov: 48},
        end: {pos: [-1.4, 2.8, 3.4], lookAt: [-3.1, 2.1, -1.6], fov: 47},
      },
      rightMedium: {
        start: {pos: [0.8, 2.9, 3.8], lookAt: [3.1, 2.1, -1.6], fov: 48},
        end: {pos: [1.4, 2.8, 3.4], lookAt: [3.1, 2.1, -1.6], fov: 47},
      },
    },
  },

  IndoorLoungeCorner: {
    id: 'IndoorLoungeCorner',
    label: 'Cozy Indoor Cafe & Lounge (Interior)',
    isInterior: true,
    boundsKey: 'IndoorLoungeCorner',
    slots: {
      center: {pos: [0, 0.02, 0.2], rotY: 0.08},
      left: {pos: [-3.0, 0.02, -1.6], rotY: 0.52},
      right: {pos: [3.0, 0.02, -1.6], rotY: -0.52},
      back: {pos: [0, 0.02, -5.0], rotY: 0.0},
    },
    bgSlots: [
      {pos: [-6.0, 0.02, -3.5], rotY: 0.5, pose: 'talk', face: 'happy'},
      {pos: [6.0, 0.02, -3.5], rotY: -0.5, pose: 'crossedArms', face: 'closedSmile'},
      {pos: [-5.6, 0.02, 2.8], rotY: 0.9, pose: 'idle', face: 'neutral'},
      {pos: [5.6, 0.02, 2.8], rotY: -0.9, pose: 'wave', face: 'happy'},
    ],
    cameras: {
      establishingWide: {
        start: {pos: [1.0, 3.8, 7.6], lookAt: [0, 2.1, -1.5], fov: 56},
        end: {pos: [-1.0, 3.6, 7.0], lookAt: [0, 2.1, -1.5], fov: 54},
      },
      centerMedium: {
        start: {pos: [1.2, 3.0, 5.6], lookAt: [0, 2.1, 0.2], fov: 50},
        end: {pos: [-1.0, 2.9, 5.2], lookAt: [0, 2.1, 0.2], fov: 49},
      },
      leftMedium: {
        start: {pos: [-0.8, 2.9, 3.8], lookAt: [-3.0, 2.1, -1.6], fov: 48},
        end: {pos: [-1.4, 2.8, 3.4], lookAt: [-3.0, 2.1, -1.6], fov: 47},
      },
      rightMedium: {
        start: {pos: [0.8, 2.9, 3.8], lookAt: [3.0, 2.1, -1.6], fov: 48},
        end: {pos: [1.4, 2.8, 3.4], lookAt: [3.0, 2.1, -1.6], fov: 47},
      },
    },
  },

  SinTowerStreet: {
    id: 'SinTowerStreet',
    label: 'Sin Tower Skyscraper Street (Exterior)',
    isInterior: false,
    slots: {
      center: {pos: [0, 0.02, 0.4], rotY: 0.08},
      left: {pos: [-3.1, 0.02, -1.2], rotY: 0.55},
      right: {pos: [3.1, 0.02, -1.2], rotY: -0.55},
      back: {pos: [0, 0.02, -4.8], rotY: 0.0},
    },
    bgSlots: [
      {pos: [-6.4, 0.02, -2.0], rotY: 0.5, pose: 'crossedArms', face: 'neutral'},
      {pos: [6.4, 0.02, -2.0], rotY: -0.5, pose: 'talk', face: 'happy'},
      {pos: [-5.0, 0.02, -6.0], rotY: 0.3, pose: 'idle', face: 'hmph'},
      {pos: [5.0, 0.02, -6.0], rotY: -0.3, pose: 'wave', face: 'closedSmile'},
    ],
    cameras: {
      establishingWide: {
        start: {pos: [1.2, 4.3, 8.8], lookAt: [0, 2.2, -1.8], fov: 56},
        end: {pos: [-1.2, 4.1, 8.2], lookAt: [0, 2.2, -1.8], fov: 54},
      },
      centerMedium: {
        start: {pos: [1.2, 3.1, 6.0], lookAt: [0, 2.2, 0.4], fov: 50},
        end: {pos: [-1.0, 3.0, 5.6], lookAt: [0, 2.2, 0.4], fov: 49},
      },
      leftMedium: {
        start: {pos: [-0.8, 3.0, 4.2], lookAt: [-3.1, 2.2, -1.2], fov: 48},
        end: {pos: [-1.4, 2.9, 3.8], lookAt: [-3.1, 2.2, -1.2], fov: 47},
      },
      rightMedium: {
        start: {pos: [0.8, 3.0, 4.2], lookAt: [3.1, 2.2, -1.2], fov: 48},
        end: {pos: [1.4, 2.9, 3.8], lookAt: [3.1, 2.2, -1.2], fov: 47},
      },
    },
  },

  InvertedAbyssBasement: {
    id: 'InvertedAbyssBasement',
    label: 'Inverted Abyss Underground Basement (Interior)',
    isInterior: true,
    boundsKey: 'InvertedAbyssBasement',
    slots: {
      center: {pos: [0, 0.02, 0.2], rotY: 0.06},
      left: {pos: [-3.0, 0.02, -1.6], rotY: 0.52},
      right: {pos: [3.0, 0.02, -1.6], rotY: -0.52},
      back: {pos: [0, 0.02, -5.0], rotY: 0.0},
    },
    bgSlots: [
      {pos: [-6.0, 0.02, -3.2], rotY: 0.5, pose: 'scared', face: 'ohMy'},
      {pos: [6.0, 0.02, -3.2], rotY: -0.5, pose: 'crossedArms', face: 'neutral'},
      {pos: [-5.6, 0.02, 2.8], rotY: 0.9, pose: 'idle', face: 'hmph'},
      {pos: [5.6, 0.02, 2.8], rotY: -0.9, pose: 'think', face: 'confused'},
    ],
    cameras: {
      establishingWide: {
        start: {pos: [1.0, 3.8, 7.6], lookAt: [0, 2.1, -1.6], fov: 56},
        end: {pos: [-1.0, 3.6, 7.0], lookAt: [0, 2.1, -1.6], fov: 54},
      },
      centerMedium: {
        start: {pos: [1.2, 2.9, 5.6], lookAt: [0, 2.1, 0.2], fov: 50},
        end: {pos: [-1.0, 2.8, 5.2], lookAt: [0, 2.1, 0.2], fov: 49},
      },
      leftMedium: {
        start: {pos: [-0.8, 2.9, 3.8], lookAt: [-3.0, 2.1, -1.6], fov: 48},
        end: {pos: [-1.4, 2.8, 3.4], lookAt: [-3.0, 2.1, -1.6], fov: 47},
      },
      rightMedium: {
        start: {pos: [0.8, 2.9, 3.8], lookAt: [3.0, 2.1, -1.6], fov: 48},
        end: {pos: [1.4, 2.8, 3.4], lookAt: [3.0, 2.1, -1.6], fov: 47},
      },
    },
  },
};

export const BASE_LOCATION_IDS = [
  'RobloxTown',
  'SchoolExterior',
  'SchoolHallway',
  'SchoolClassroom',
  'SchoolBasement',
  'DanielBedroom',
  'MansionNeighborhood',
  'MansionInterior',
  'MayorsVault',
  'VIPLounge',
  'BakeryInterior',
  'SecretSleepBunker',
  'IndoorLoungeCorner',
  'ShadowForest',
];

const REALISTIC_MOOD_PACKS = [
  ['Morning', 'Crisp Morning', 'morning', '#38bdf8'],
  ['Day', 'Sunny Afternoon', 'day', '#0ea5e9'],
  ['GoldenHour', 'Golden Hour', 'golden_hour', '#f59e0b'],
  ['Sunset', 'Warm Sunset', 'sunset', '#f97316'],
  ['EveningRush', 'Busy Evening', 'sunset', '#eab308'],
  ['Night', 'Late Night', 'night', '#94a3b8'],
  ['RainyStorm', 'Overcast & Stormy', 'stormy', '#64748b'],
  ['CampusEvent', 'Award & Event Setup', 'day', '#dc2626'],
  ['WeekendHangout', 'Weekend Hangout', 'golden_hour', '#16a34a'],
];

export const CINEMATIC_CAMERA_KEYS = [
  'establishingWide',
  'highAngleWide',
  'overShoulderLeft',
  'overShoulderRight',
  'closeUpCenter',
  'closeUpLeft',
  'closeUpRight',
  'lowAngleHero',
  'dutchTension',
  'centerMedium',
  'leftMedium',
  'rightMedium',
  'macroPropInsert',
];

function buildCinematicCameras(base) {
  const c = base.slots?.center?.pos ?? [0, 0, 0];
  const l = base.slots?.left?.pos ?? [-2.8, 0, -1.2];
  const r = base.slots?.right?.pos ?? [2.8, 0, -1.2];
  const round2 = (n) => Math.round(n * 100) / 100;

  return {
    ...base.cameras,
    closeUpCenter: {
      start: {pos: [round2(c[0] + 0.35), 2.58, round2(c[2] + 3.0)], lookAt: [c[0], 2.45, c[2]], fov: 40},
      end: {pos: [round2(c[0] - 0.15), 2.56, round2(c[2] + 2.65)], lookAt: [c[0], 2.48, c[2]], fov: 37},
    },
    closeUpLeft: {
      start: {pos: [round2(l[0] + 1.15), 2.58, round2(l[2] + 2.75)], lookAt: [l[0], 2.45, l[2]], fov: 40},
      end: {pos: [round2(l[0] + 0.85), 2.56, round2(l[2] + 2.45)], lookAt: [l[0], 2.48, l[2]], fov: 37},
    },
    closeUpRight: {
      start: {pos: [round2(r[0] - 1.15), 2.58, round2(r[2] + 2.75)], lookAt: [r[0], 2.45, r[2]], fov: 40},
      end: {pos: [round2(r[0] - 0.85), 2.56, round2(r[2] + 2.45)], lookAt: [r[0], 2.48, r[2]], fov: 37},
    },
    lowAngleHero: {
      start: {pos: [round2(c[0] + 0.9), 1.18, round2(c[2] + 4.4)], lookAt: [c[0], 2.38, c[2]], fov: 52},
      end: {pos: [round2(c[0] - 0.4), 1.12, round2(c[2] + 3.8)], lookAt: [c[0], 2.46, c[2]], fov: 48},
    },
    overShoulderLeft: {
      start: {pos: [round2(l[0] - 0.6), 2.58, round2(l[2] + 1.75)], lookAt: [round2((c[0] + r[0]) * 0.5), 2.25, round2((c[2] + r[2]) * 0.5)], fov: 46},
      end: {pos: [round2(l[0] - 0.35), 2.54, round2(l[2] + 1.45)], lookAt: [round2((c[0] + r[0]) * 0.5), 2.25, round2((c[2] + r[2]) * 0.5)], fov: 44},
    },
    overShoulderRight: {
      start: {pos: [round2(r[0] + 0.6), 2.58, round2(r[2] + 1.75)], lookAt: [round2((c[0] + l[0]) * 0.5), 2.25, round2((c[2] + l[2]) * 0.5)], fov: 46},
      end: {pos: [round2(r[0] + 0.35), 2.54, round2(r[2] + 1.45)], lookAt: [round2((c[0] + l[0]) * 0.5), 2.25, round2((c[2] + l[2]) * 0.5)], fov: 44},
    },
    highAngleWide: {
      start: {pos: [round2(c[0] + 1.2), 5.4, round2(c[2] + 6.8)], lookAt: [0, 1.6, round2(c[2] - 1.5)], fov: 54},
      end: {pos: [round2(c[0] - 1.0), 5.1, round2(c[2] + 6.2)], lookAt: [0, 1.6, round2(c[2] - 1.5)], fov: 51},
    },
    dutchTension: {
      start: {pos: [round2(c[0] - 0.7), 2.3, round2(c[2] + 3.9)], lookAt: [c[0], 2.4, c[2]], fov: 46},
      end: {pos: [round2(c[0] + 0.2), 2.48, round2(c[2] + 2.5)], lookAt: [c[0], 2.5, c[2]], fov: 36},
    },
    macroPropInsert: {
      start: {pos: [round2(c[0] + 0.35), 2.05, round2(c[2] + 2.1)], lookAt: [c[0], 1.75, round2(c[2] - 0.5)], fov: 36},
      end: {pos: [round2(c[0] + 0.15), 2.0, round2(c[2] + 1.65)], lookAt: [c[0], 1.72, round2(c[2] - 0.5)], fov: 33},
    },
  };
}

function clampToRoomBounds(pos, roomBounds) {
  const round2 = (n) => Math.round(n * 100) / 100;
  if (!roomBounds || typeof roomBounds !== 'object') {
    return [round2(pos[0]), round2(pos[1]), round2(pos[2])];
  }
  const minX = Number.isFinite(roomBounds.minX) ? roomBounds.minX : -Infinity;
  const maxX = Number.isFinite(roomBounds.maxX) ? roomBounds.maxX : Infinity;
  const minY = Number.isFinite(roomBounds.minY) ? roomBounds.minY : -Infinity;
  const maxY = Number.isFinite(roomBounds.maxY) ? roomBounds.maxY : Infinity;
  const minZ = Number.isFinite(roomBounds.minZ) ? roomBounds.minZ : -Infinity;
  const maxZ = Number.isFinite(roomBounds.maxZ) ? roomBounds.maxZ : Infinity;
  return [
    round2(Math.min(maxX, Math.max(minX, pos[0]))),
    round2(Math.min(maxY, Math.max(minY, pos[1]))),
    round2(Math.min(maxZ, Math.max(minZ, pos[2]))),
  ];
}

export function computeTargetCamera({slotPos, propPos, cameraPreset = 'centerMedium', roomBounds = null} = {}) {
  const round2 = (n) => Math.round(n * 100) / 100;
  const isPropShot =
    cameraPreset === 'macroPropInsert' ||
    (Array.isArray(propPos) && propPos.length === 3 && (!Array.isArray(slotPos) || slotPos.length !== 3));

  const targetBase = isPropShot
    ? Array.isArray(propPos) && propPos.length === 3
      ? propPos
      : [0, 0, -2.6]
    : Array.isArray(slotPos) && slotPos.length === 3
      ? slotPos
      : [0, 0, 0];

  const [tx, ty, tz] = targetBase;

  if (isPropShot) {
    // Frame readable prop face (center ~ ty + 1.15) in the upper 60% of the 9:16 screen (well above the 68% caption band).
    const aimY = round2(ty <= 0.5 ? ty + 0.9 : ty - 0.25);
    const startPos = clampToRoomBounds([tx + 0.25, aimY + 0.35, tz + 2.2], roomBounds);
    const endPos = clampToRoomBounds([tx + 0.08, aimY + 0.3, tz + 1.7], roomBounds);
    return {
      start: {pos: startPos, lookAt: [round2(tx), aimY, round2(tz)], fov: 36},
      end: {pos: endPos, lookAt: [round2(tx), round2(aimY + 0.02), round2(tz)], fov: 33},
    };
  }

  // Actor-targeted shots: aim at chest/head (y ~ 1.75-2.25, shifted slightly down so subject sits in top 60% of 9:16).
  const PRESET_RIGS = {
    closeUpCenter: {s: [0.35, 2.35, 2.8, 1.95, 40], e: [-0.15, 2.3, 2.45, 1.98, 37]},
    closeUpLeft: {s: [1.0, 2.35, 2.6, 1.95, 40], e: [0.7, 2.3, 2.25, 1.98, 37]},
    closeUpRight: {s: [-1.0, 2.35, 2.6, 1.95, 40], e: [-0.7, 2.3, 2.25, 1.98, 37]},
    overShoulderLeft: {s: [-1.45, 2.38, 3.1, 1.9, 44], e: [-1.1, 2.32, 2.75, 1.92, 41]},
    overShoulderRight: {s: [1.45, 2.38, 3.1, 1.9, 44], e: [1.1, 2.32, 2.75, 1.92, 41]},
    lowAngleHero: {s: [0.85, 1.25, 4.1, 1.95, 50], e: [-0.35, 1.18, 3.55, 2.02, 46]},
    dutchTension: {s: [-0.65, 2.2, 3.5, 1.9, 46], e: [0.25, 2.32, 2.4, 1.96, 36]},
    highAngleWide: {s: [1.1, 4.6, 6.2, 1.75, 54], e: [-0.9, 4.3, 5.6, 1.75, 51]},
    establishingWide: {s: [0.8, 3.6, 6.8, 1.8, 54], e: [-0.7, 3.35, 6.1, 1.82, 52]},
    leftMedium: {s: [1.15, 2.55, 4.2, 1.85, 46], e: [0.7, 2.45, 3.7, 1.88, 44]},
    rightMedium: {s: [-1.15, 2.55, 4.2, 1.85, 46], e: [-0.7, 2.45, 3.7, 1.88, 44]},
    centerMedium: {s: [0.9, 2.55, 4.5, 1.85, 46], e: [-0.55, 2.45, 4.0, 1.88, 44]},
  };

  const rig = PRESET_RIGS[cameraPreset] || PRESET_RIGS.centerMedium;
  const startPos = clampToRoomBounds([tx + rig.s[0], ty + rig.s[1], tz + rig.s[2]], roomBounds);
  const endPos = clampToRoomBounds([tx + rig.e[0], ty + rig.e[1], tz + rig.e[2]], roomBounds);

  return {
    start: {pos: startPos, lookAt: [round2(tx), round2(ty + rig.s[3]), round2(tz)], fov: rig.s[4]},
    end: {pos: endPos, lookAt: [round2(tx), round2(ty + rig.e[3]), round2(tz)], fov: rig.e[4]},
  };
}

export function computeWalkEndpoints(slotPos, moveKind, isInterior = false) {
  if (!Array.isArray(slotPos) || slotPos.length !== 3) return null;
  const [x, y, z] = slotPos;
  const maxX = isInterior ? 4.0 : 5.5;
  const clampX = (v) => Math.round(Math.max(-maxX, Math.min(maxX, v)) * 100) / 100;
  const round2 = (v) => Math.round(v * 100) / 100;
  switch (moveKind) {
    case 'enterLeft':
      return {moveFrom: [clampX(x - 3.0), y, round2(z - 0.6)], moveTo: [x, y, z]};
    case 'enterRight':
      return {moveFrom: [clampX(x + 3.0), y, round2(z - 0.6)], moveTo: [x, y, z]};
    case 'approachCenter':
      return {moveFrom: [x, y, round2(z - 2.6)], moveTo: [x, y, z]};
    case 'stepBack':
      return {moveFrom: [x, y, round2(z + 0.6)], moveTo: [x, y, round2(z - 1.8)]};
    case 'pace':
      return {moveFrom: [clampX(x - 1.6), y, z], moveTo: [clampX(x + 1.4), y, z]};
    default:
      return null;
  }
}

const VARIANT_PRESETS = {};
const VARIANT_IDS = [];

for (const baseLocation of BASE_LOCATION_IDS) {
  const base = BASE_LOCATION_PRESETS[baseLocation];
  if (!base) continue;
  base.cameras = buildCinematicCameras(base);
  for (const [suffix, labelSuffix, mood, accentColor] of REALISTIC_MOOD_PACKS) {
    const id = `${baseLocation}_${suffix}`;
    VARIANT_IDS.push(id);
    VARIANT_PRESETS[id] = {
      ...base,
      id,
      baseLocation,
      label: `${base.label} — ${labelSuffix}`,
      mood,
      accentColor,
    };
  }
}

export const LOCATION_PRESETS = {
  ...BASE_LOCATION_PRESETS,
  ...VARIANT_PRESETS,
};

export const LOCATION_IDS = VARIANT_IDS;
