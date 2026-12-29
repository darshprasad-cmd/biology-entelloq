/* Coordinates use the supplied 1672 × 941 reference frame. Each path follows
   one visible structure. Transparent negative space is never a valid answer. */
const scenes={
  cage:{name:'Thorax',study:'chest',model:'Thoracic cage',detail:'Sternum, ribs, cartilage and clavicles.',bounds:[340,1290],
    clip:'M120 160H381V57H1570V936H1101V874H572V936H120Z',
    alt:'Anterior rib cage. A mint outline traces the sternum in front of the heart.'},
  cavity:{name:'Thorax',study:'thorax',model:'Thoracic organs',detail:'The lungs flank the heart above the diaphragm.',bounds:[210,1460],
    clip:'M126 167H366V57H1564V936H1122V866H551V936H126Z',
    alt:'The chest wall has been opened. Forceps indicate the fine covering around the heart.'},
  heart:{name:'Thorax',study:'heart-casts',model:'Heart surface',detail:'Outer wall and coronary vessels. Switch to Dissect to reveal the chamber casts.',bounds:[441,1240],
    clip:'M135 162H466V57H1570V864H135Z',alt:'Frontal heart section with valves and supporting cords. The thicker ventricular wall is on the viewer’s right.'},
  kidney:{name:'Kidney',card:'Kidney',study:'renal-pair',model:'Right kidney',detail:'Exterior with the adrenal gland above it.',bounds:[335,1481],
    clip:'M121 222H375V57H1600V936H1108V870H561V936H121Z',
    alt:'Kidney section with striated pyramids pointing inward toward the pale collecting system.'},
  brain:{name:'Brain',card:'Brain',study:'cerebrum',model:'Cerebral hemisphere',detail:'A hemisphere is hidden to show deeper structures.',bounds:[212,1543],
    clip:'M131 205H410V57H1600V860H131Z',alt:'Separated brain hemispheres with the pale corpus callosum, brainstem and branching cerebellar white matter.'},
  abdomen:{name:'Abdomen',card:'Liver and gallbladder',study:'abdomen',model:'Upper abdomen',detail:'Liver, stomach and nearby organs in their relative positions.',bounds:[305,1580],
    clip:'M123 215H450V57H1636V861H123Z',alt:'Liver reflected above the gallbladder, alongside the stomach, duodenum and pancreas.'}
};
const pyramids=[
'M584 304Q568 251 665 205Q748 162 764 229L791 394Q797 426 760 407L604 324Z',
'M787 203C794 108 933 97 958 165Q983 230 899 333Q879 354 842 317Q787 254 787 203Z',
'M982 250Q967 153 1024 143Q1115 133 1130 201Q1130 281 1031 332Q986 338 982 250Z',
'M486 470Q468 414 521 359Q598 294 700 476Q712 509 653 495Q502 527 486 470Z',
'M454 556Q462 502 618 531Q730 551 572 694Q517 735 466 645Q445 590 454 556Z',
'M625 703Q655 650 781 621Q874 605 797 779Q766 841 664 784Q608 749 625 703Z',
'M850 728Q867 595 914 636Q1048 742 965 770Q840 836 850 728Z'];
const steps=[
['cage',1,'Thoracic cage','Lift the sternum up and to the left.','The sternum anchors the front of the chest wall. Open the cage to see the lungs and heart.',[-1,-1],
'M719 230Q705 185 750 179L837 179Q859 178 865 219Q816 249 806 278L786 369L754 516L710 632Q690 655 683 608L675 522L694 383L727 277Z'],
['cavity',2,'Thoracic cavity','Draw the pericardium to the right.','The pericardium surrounds the heart. Fluid between its serous layers reduces friction as the heart beats.',[1,.3],
'M650 466Q667 375 771 351Q806 307 846 360Q858 400 913 401Q1004 494 1092 589Q1071 605 1007 581Q907 567 836 523Q742 545 675 668Q622 646 650 466Z'],
['heart',3,'Heart exploration','Select the thicker ventricular wall.','The left ventricle pumps through the systemic circulation. Its muscular wall is thicker than the right ventricle’s.',null,
'M1030 320Q1221 384 1139 623Q1079 788 910 847L868 805Q1020 716 1065 562Q1100 415 1030 320Z'],
['kidney',1,'Renal cortex','Find the tissue around the pyramids.','The outer cortex continues between the pyramids as renal columns.',null,
'M1128 362Q1314 25 897 60Q556 81 394 409Q276 660 505 821C725 958 1042 861 1062 668L999 647Q1032 838 801 823Q563 849 459 668Q369 446 603 261Q791 85 1032 123Q1204 139 1101 344Z'],
['kidney',2,'Renal pyramids','Select a renal pyramid.','The striated pyramids form part of the medulla. Each tip, or papilla, drains into a minor calyx.',null,...pyramids],
['kidney',3,'Renal pelvis','Select the funnel leading to the ureter.','The major calyces empty into the renal pelvis, which narrows to become the ureter.',null,
'M761 514Q894 454 967 403Q1111 445 1127 656L1089 659Q1019 503 921 550Q855 568 761 514Z'],
['brain',1,'Cerebral cortex','Select the folded outer surface.','The ridges are gyri and the grooves are sulci. The folds increase surface area.',null,
'M227 593Q248 236 616 109Q834 19 770 207Q616 445 647 744Q592 960 274 696Z',
'M777 189Q1062 -54 1376 209Q1583 421 1470 587L1234 448Q1176 196 777 296Z'],
['brain',2,'Cerebral hemispheres','Drag the near hemisphere to the left.','The pale arch on the exposed medial face is the corpus callosum. Its fibres connect the two hemispheres.',[-1,0],
'M228 592Q243 263 615 112Q831 12 771 191Q620 464 649 728Q604 942 279 714Z'],
['brain',3,'Cerebellum','Find the branching white matter.','The tree-like white matter inside the cerebellum is called the arbor vitae.',null,
'M1098 648Q1141 425 1327 532Q1500 659 1307 792Q1146 884 1088 785Z'],
['abdomen',1,'Stomach','Select the stomach beside the liver.','The stomach leads into the duodenum. Follow its curved lower edge toward the first part of the small intestine.',null,
'M783 559Q800 420 985 441Q1127 447 1229 199Q1318 60 1491 210Q1689 489 1380 656Q1211 739 875 560Z'],
['abdomen',2,'Liver and gallbladder','Lift the liver to expose the gallbladder.','Look beneath the liver for the olive-green sac. The liver produces bile.',[0,-1],
'M327 645Q327 213 646 81Q807 44 955 105Q1150 70 1236 165Q1046 337 960 320Q926 216 698 381Q433 431 327 645Z'],
['abdomen',3,'Gallbladder','Select the sac under the liver.','The gallbladder stores and concentrates bile. The ducts carry bile to the duodenum.',null,
'M469 507Q469 430 676 382Q606 565 511 556Q478 552 469 507Z']
].map(([key,num,title,hint,fact,dir,...paths])=>({key,num,title,hint,fact,dir,paths}));
const landmarks=[0,1,2,3,6,9];
