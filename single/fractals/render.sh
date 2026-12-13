#!/bin/bash
# Randează cele 9 fundaluri în /tmp/fr/*.ppm (W=1600) — parametri: tip ieșire W cx cy lățime iter jr ji paletă(12)
W=${1:-1600}; F=/tmp/fr/fr; O=/tmp/fr
FR_RAMP=150 $F mandel  $O/home.ppm     $W -0.743643887037158 0.131825904205312 0.0006 2500 0 0  .45 .35 .60  .55 .55 .55  1 1 1  .60 .75 .90 &
FR_RAMP=10 $F julia   $O/articole.ppm $W 0 0 3.4 600 -0.8 0.156  .50 .35 .10  .50 .45 .30  1 1 1  .00 .10 .20 &
wait
$F newton  $O/etichete.ppm $W 0 0 3.0 60 0 0  .50 .50 .50  .50 .50 .50  1 1 1  .00 .33 .67 &
FR_RAMP=25 $F ship    $O/laborator.ppm $W -1.861 -0.005 0.02 1500 0 0  .50 .35 .25  .50 .45 .40  1 1 1  .00 .20 .35 &
wait
FR_RAMP=14 $F tricorn $O/media.ppm    $W -0.2 0 3.4 400 0 0  .40 .50 .55  .50 .50 .45  1 1 1  .55 .65 .75 &
FR_RAMP=10 $F julia   $O/afise.ppm    $W 0 0 3.2 600 0.285 0.01  .55 .35 .50  .45 .45 .50  1 1 1  .80 .90 .00 &
wait
$F carpet  $O/qr.ppm       $W 0 0 1 1 0 0  .35 .55 .45  .50 .50 .50  1 1 1  .20 .45 .65 &
FR_RAMP=8 $F julia   $O/contact.ppm  $W 0 0 3.0 600 0.0 1.0  .20 .50 .45  .45 .50 .50  1 1 1  .30 .50 .70 &
wait
FR_RAMP=90 $F mandel  $O/articol.ppm  $W -0.7453 0.1127 0.0060 2000 0 0  .55 .30 .40  .50 .45 .45  1 1 1  .00 .15 .30
