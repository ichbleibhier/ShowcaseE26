"""Fe's anatomy, measured off the reference sheet rather than remembered.

Every number here came from pixels. The neutral pose on
01_Primary_Labeled_Reference.png was flood-filled away from its background and
the remaining mask measured: 137 x 153 px, so Fe is TALLER THAN HE IS WIDE,
0.895 : 1. Several earlier builds had that the wrong way round because the
word "stubby" had been doing the work a measurement should have done.

Heights below are fractions of his total height, half-widths are fractions of
that same height, so everything stays in one unit and the silhouette can be
compared against the reference by scaling alone.

READ THE PROFILE, NOT THE PART LIST. There is no neck and no join anywhere:
one surface runs from the crown to the hem, widening the whole way down. The
head is not a separate ball - it is simply where the profile is narrow.
"""

# The profile comes off the reference, row by row. The neutral pose was
# flood-filled away from its background and every scanline of the resulting
# 176 x 174 mask measured, so these are pixels, not adjectives. Two things
# that measurement overturned:
#
#   * He is 1.011 wide to 1.000 tall - square in the box, not narrow. An
#     earlier reading of 0.895 came from a brightness threshold that had
#     quietly dropped the arms, which are dimmer than the body.
#   * The arms peak at 0.46 of his height, not at 0.40, and they are the
#     widest thing about him.
#
# The bottom curls UNDER. Run the profile out to its widest at z = 0 and the
# loft terminates in a cut rim with a flat disc beneath it, which is the base
# of a drinking glass - blind reviewers called it a vase foot and a snow-globe
# base independently of each other. Pulling the last few rings back in turns
# the contact into a rounded lobe instead.
#
# Interpolation is Catmull-Rom, not linear: a table run straight into a
# zero-radius crown produces a cone, which is exactly how the first lofted
# build came out a chess pawn.
_PROFILE = [
    (0.000, 0.250),  # the underside curls under; see the note below
    (0.035, 0.312),  # the widest part of the feet
    (0.090, 0.298),  # and the pinch just above them
    (0.16, 0.315),
    (0.24, 0.345),
    (0.32, 0.370),
    (0.44, 0.382),
    (0.56, 0.385),   # widest the body itself ever gets
    (0.64, 0.350),
    (0.72, 0.318),
    (0.80, 0.288),
    (0.88, 0.238),
    (0.94, 0.185),
    (0.96, 0.152),   # measured; the crown stays broad far up
    (0.98, 0.110),
    (0.995, 0.045),
    (1.00, 0.000),
]


def profile_at(z):
    """Half-width at height z, as a fraction of total height."""
    z = min(max(z, 0.0), 1.0)
    n = len(_PROFILE)
    i = 0
    while i < n - 2 and z > _PROFILE[i + 1][0]:
        i += 1
    z0, r0 = _PROFILE[i]
    z1, r1 = _PROFILE[i + 1]
    rm = _PROFILE[i - 1][1] if i > 0 else r0 - (r1 - r0)
    rp = _PROFILE[i + 2][1] if i + 2 < n else r1 + (r1 - r0)
    t = (z - z0) / (z1 - z0) if z1 > z0 else 0.0
    t2, t3 = t * t, t * t * t
    return 0.5 * ((2 * r0) + (-rm + r1) * t
                  + (2 * rm - 5 * r0 + 4 * r1 - rp) * t2
                  + (-rm + 3 * r0 - 3 * r1 + rp) * t3)


# Arms. In the reference they are rounded paddles that leave the side at about
# four tenths of his height and hang slightly down and forward. They are not
# cylinders attached to a torso: the body's own surface swells into them
# through a wide concave fillet, the way a mitten's thumb leaves its palm.
# That fillet is the whole difference between an arm and a handle.
ARM = {
    "z_centre":   0.460,   # measured, and higher than it looks
    "z_spread":   0.108,  # wider, so no corner forms where arm meets dome   # vertical falloff of the swell
    "reach":      0.125,   # measured: arms are the widest part of him   # added to the half-width at the peak
    "sharpness":  2.2,     # angular concentration around +/- X
    "droop":      0.055,   # peak pushed below z_centre on the way out
    "forward":   -0.030,   # arms sit slightly toward the viewer
    "flatten":    0.20,   # plump, not finned: a flattened paddle reads as a wing    # how much the paddle is squashed front-to-back
}

# The hem rests on two lobes with a shallow arch between them, which is what
# gives him a stance instead of a base. The bottom is therefore not flat: it
# is lowest out at the sides and lifts toward the front and back centre.
# The arch is a shallow narrow notch between two feet, not a bell's mouth.
HEM = {"arch": 0.062, "lobe_power": 2.5, "fade_to": 0.13}

# Nothing is mirrored. These are small, deliberate, and the same every build.
ASYMMETRY = {"lean": 0.012, "arm_bias": 0.055, "twist": 0.035}

# The iron core: a sphere, suspended low and a little to his left, large
# enough to be the thing you look at after the eyes.
CORE = {"centre": (0.058, 0.040, 0.300), "radius": 0.165}

# The eyes: warm arcs opening upward, high on the face, and NOT a matched
# pair - the reference's left arc is wider and flatter than its right.
EYES = {
    "z": 0.737, "dx": 0.134, "y": -0.250,
    "span_l": 0.150, "span_r": 0.132,
    "lift_l": 0.046, "lift_r": 0.052,
    "tube": 0.019,
}

HEIGHT = 1.0
WIDTH  = 0.895   # measured, not chosen
