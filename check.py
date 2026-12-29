import cv2 as cv,glob,sys,numpy as np
for f in sorted(glob.glob(sys.argv[1]+'/*_0_0.png')):
 a=cv.imread(f,0)
 pts=[]
 for x in (445,755):
  roi=a[690:750,x-35:x+35]
  _,_,(u,v),_=cv.minMaxLoc(cv.GaussianBlur(roi,(23,23),5))
  pts.append((x-35+u,690+v))
 print(f,pts,pts[1][0]-pts[0][0],np.mean(pts,axis=0))
