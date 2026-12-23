import duckdb,time,os,numpy as np
z=np.load('/home/claude/w/align.npz');P,arc=z['P'],z['arc']
s=np.arange(0,arc[-1],100.);lo=np.interp(s,arc,P[:,0]);la=np.interp(s,arc,P[:,1])
b=set()
G=.02
for x,y in zip(lo,la):b.add((int(np.floor(x/G)),int(np.floor(y/G))))
c=duckdb.connect();c.execute("install httpfs;load httpfs;install spatial;load spatial;set s3_region='us-west-2';set threads=2;set memory_limit='1500MB';set preserve_insertion_order=false;set http_retries=8;")
c.execute("create table cells(cx int,cy int)");c.executemany("insert into cells values(?,?)",sorted(b))
t=time.time()
R='s3://overturemaps-us-west-2/release/2026-12-16.0/'
c.execute(f"""copy (select id,subtype,class,names.primary nm,routes,road_surface,bbox.xmin x0,bbox.ymin y0,bbox.xmax x1,bbox.ymax y1,ST_AsText(geometry) wkt from read_parquet('{R}theme=transportation/type=segment/*',hive_partitioning=1)
 where bbox.xmin>-84.4 and bbox.xmax<-68.7 and bbox.ymin>34.5 and bbox.ymax<46.0 and exists(select 1 from cells where cx between floor(bbox.xmin/{G}) and floor(bbox.xmax/{G}) and cy between floor(bbox.ymin/{G}) and floor(bbox.ymax/{G}))) to '/home/claude/w/seg.parquet'""")
print(c.execute("select subtype,class,count(*) from '/home/claude/w/seg.parquet' group by all order by 3 desc limit 30").fetchall(),time.time()-t)
