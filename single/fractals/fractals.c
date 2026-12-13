// Randare fractali pentru fundalurile ORB (teatru imersiv). gcc -O3 -march=native -ffast-math -fopenmp fractals.c -o fr -lm
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct { double a[3], b[3], c[3], d[3]; } Pal;
static void pal(const Pal *p, double t, unsigned char *o) {
  for (int k = 0; k < 3; k++) {
    double v = p->a[k] + p->b[k] * cos(6.28318530718 * (p->c[k] * t + p->d[k]));
    v = v < 0 ? 0 : v > 1 ? 1 : v; o[k] = (unsigned char)(pow(v, 1.15) * 255);
  }
}
int main(int argc, char **argv) {
  if (argc < 4) return 1;
  const char *kind = argv[1]; const char *out = argv[2]; int W = atoi(argv[3]), H = W * 9 / 16;
  double cx = atof(argv[4]), cy = atof(argv[5]), w = atof(argv[6]); int maxit = atoi(argv[7]);
  double jr = argc > 8 ? atof(argv[8]) : 0, ji = argc > 9 ? atof(argv[9]) : 0;
  double pa[12]; for (int i = 0; i < 12; i++) pa[i] = argc > 10 + i ? atof(argv[10 + i]) : 0;
  Pal P = {{pa[0], pa[1], pa[2]}, {pa[3], pa[4], pa[5]}, {pa[6], pa[7], pa[8]}, {pa[9], pa[10], pa[11]}};
  double h = w * H / W;
  unsigned char *img = malloc((size_t)W * H * 3);
  #pragma omp parallel for schedule(dynamic, 4)
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    double acc[3] = {0, 0, 0}; int n = 0;
    for (int sy = 0; sy < 2; sy++) for (int sx = 0; sx < 2; sx++) {
      double px = cx + ((x + (sx + .5) / 2) / W - .5) * w, py = cy + ((y + (sy + .5) / 2) / H - .5) * h;
      unsigned char col[3] = {0, 0, 0};
      if (!strcmp(kind, "carpet")) {
        // covor Sierpinski: adâncimea la care punctul cade într-o "gaură" (ca un cod QR fractal)
        double u = (x + (sx + .5) / 2) / W * 2187.0, v = (y + (sy + .5) / 2) / W * 2187.0; long X = (long)u, Y = (long)v;
        int depth = 0; long a = X, b = Y; double shade = 0;
        for (int i = 0; i < 7; i++) { if (a % 3 == 1 && b % 3 == 1) { depth = i + 1; break; } a /= 3; b /= 3; }
        if (depth) pal(&P, depth / 7.0 + 0.02 * ((X * 7 + Y * 13) & 3), col);
        (void)shade;
      } else if (!strcmp(kind, "newton")) {
        double zr = px, zi = py; int it = 0; int root = 0;
        for (; it < maxit; it++) { // z^3 - 1
          double r2 = zr * zr + zi * zi; if (r2 < 1e-12) break;
          double z2r = zr * zr - zi * zi, z2i = 2 * zr * zi;       // z^2
          double z3r = z2r * zr - z2i * zi - 1, z3i = z2r * zi + z2i * zr; // z^3-1
          double dr = 3 * z2r, di = 3 * z2i;                         // 3z^2
          double den = dr * dr + di * di; if (den < 1e-18) break;
          double qr = (z3r * dr + z3i * di) / den, qi = (z3i * dr - z3r * di) / den;
          zr -= qr; zi -= qi;
          if (qr * qr + qi * qi < 1e-12) { double ang = atan2(zi, zr); root = ang > 1 ? 1 : ang < -1 ? 2 : 0; break; }
        }
        double t = root / 3.0 + 0.5 * (1.0 - (double)it / 40) * 0.5; pal(&P, t, col);
        double f = 0.18 + 0.82 * fmin(1.0, (double)it / 22.0); for (int k = 0; k < 3; k++) col[k] = (unsigned char)(col[k] * f);
      } else {
        double zr, zi, cr, ci; int mode = 0;
        if (!strcmp(kind, "julia")) { zr = px; zi = py; cr = jr; ci = ji; }
        else { zr = 0; zi = 0; cr = px; ci = py; if (!strcmp(kind, "ship")) mode = 1; else if (!strcmp(kind, "multi5")) mode = 2; else if (!strcmp(kind, "tricorn")) mode = 3; }
        if (!strcmp(kind, "julia")) mode = 0;
        int it = 0; double r2 = 0;
        for (; it < maxit; it++) {
          double nr, ni;
          if (mode == 1) { double ar = fabs(zr), ai = fabs(zi); nr = ar * ar - ai * ai + cr; ni = 2 * ar * ai + ci; }
          else if (mode == 2) { double a2r = zr * zr - zi * zi, a2i = 2 * zr * zi; double a4r = a2r * a2r - a2i * a2i, a4i = 2 * a2r * a2i; nr = a4r * zr - a4i * zi + cr; ni = a4r * zi + a4i * zr + ci; }
          else if (mode == 3) { nr = zr * zr - zi * zi + cr; ni = -2 * zr * zi + ci; }
          else { nr = zr * zr - zi * zi + cr; ni = 2 * zr * zi + ci; }
          zr = nr; zi = ni; r2 = zr * zr + zi * zi; if (r2 > 1e6) break;
        }
        if (it < maxit) { double nu = it + 1 - log(log(r2) / 2) / log(2.0); pal(&P, nu * 0.02 + 0.0, col);
          double ramp = getenv("FR_RAMP") ? atof(getenv("FR_RAMP")) : 40.0; double g = 1.0 - exp(-nu / ramp); g = 0.06 + 0.94 * g;
          for (int k = 0; k < 3; k++) col[k] = (unsigned char)(col[k] * g); }
      }
      acc[0] += col[0]; acc[1] += col[1]; acc[2] += col[2]; n++;
    }
    unsigned char *o = img + ((size_t)y * W + x) * 3; for (int k = 0; k < 3; k++) o[k] = (unsigned char)(acc[k] / n);
  }
  FILE *f = fopen(out, "wb"); fprintf(f, "P6\n%d %d\n255\n", W, H); fwrite(img, 1, (size_t)W * H * 3, f); fclose(f);
  return 0;
}
