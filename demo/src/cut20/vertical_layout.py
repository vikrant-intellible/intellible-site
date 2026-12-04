"""Vertical (1080x1920) reframe of the 20 s cut. Each beat's landscape scene is split into its panels, which are
cropped from the 1920x1080 render, scaled and stacked on the scene background (no black bars).
rects: (x0, y0, x1, y1, scale) on the landscape frame, or {"segs": [(x0, x1), ...], "y": (y0, y1), "s": scale,
"T": optional fixed source time} to join column ranges side by side; y0 = top of the stack on the vertical canvas."""

VCROPS = {
    0: {"y0": 90, "gap": 30, "rects": [            # funnel: numbers + AED, piles, Sample account label
        (60, 130, 1170, 870, 0.95),
        (1210, 270, 1860, 900, 1.25),
        (1660, 1005, 1860, 1050, 1.25)]},
    1: {"y0": 90, "gap": 35, "rects": [            # Tamrah Logistics: title, CRM says, two witnesses, Confirmed
        (70, 150, 1200, 240, 0.9),
        (70, 290, 660, 450, 1.3),
        (690, 290, 1240, 530, 1.75),
        (1270, 290, 1820, 640, 1.6),
        (70, 680, 800, 800, 1.35)]},
    2: {"y0": 70, "gap": 32, "rects": [            # signal feed with Tracking, the three rules, then the counts panel
        (70, 130, 1350, 1010, 0.84),
        {"segs": [(1380, 1850)], "y": (232, 492), "s": 1.35, "T": 61.4},  # rules, taken settled (the live
        (1380, 515, 1850, 835, 1.3)]},                                     # block is still empty mid-VO)
    3: {"y0": 80, "gap": 30, "rects": [            # title, 4 winnable + 2 other-pile rows (account, pile, score | owner), piles
        (90, 140, 1090, 262, 1.0),
        {"segs": [(128, 850), (1005, 1185)], "y": (282, 768), "s": 1.18},
        (1400, 280, 1850, 700, 1.7)]},
    4: {"y0": 600, "gap": 0, "rects": [            # end card, unchanged, scaled up
        (600, 300, 1320, 760, 1.3)]},
}
