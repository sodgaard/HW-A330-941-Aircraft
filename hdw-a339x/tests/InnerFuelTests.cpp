// SPDX-License-Identifier: GPL-3.0
#include "InnerFuel.hpp"
#include "WingControl.hpp"
#include <cassert>
#include <cstdio>
#include <random>

int main() {
  InnerFuel f;
  InnerFuel::Supply pump[2]{{0,false},{1,false}};
  double tank[]{0.,800.}, demand[]{2.,3.};
  auto burn=f.burn(tank,demand,pump,true);
  assert(burn.used[0]==2 && burn.used[1]==3 && burn.remaining[1]==795);
  assert(f.burn(tank,demand,pump,false).used[0]==0);
  tank[0]=800.; tank[1]=0.; pump[0]={0,true}; pump[1]={};
  assert(f.burn(tank,demand,pump,true).remaining[0]==795);
  auto& s=f.side[0];
  s.sync(3000,true);
  double q=3000;
  assert(s.front(q)==2000 && s.aft==1000);
  assert(s.draw(q,3000,2,false)==2000 && q==1000 && s.aft==1000);
  s.sync(q,true);
  assert(s.draw(q,10,1,false)==0);
  assert(s.draw(q,10,0,true)==10 && q==990);
  s.receive(20); q+=20;
  assert(s.front(q)==0 && s.aft==1010);
  s.sync(q,false);
  assert(s.draw(q,1010,1,false)==1010 && q==0);
  assert(f.emergencySource(true,true,false,false)==2);
  assert(f.emergencySource(true,true,false,true)==3);
  assert(f.emergencySource(true,true,false,false)==3);
  assert(f.emergencySource(false,true,false,false)==2);
  assert(f.emergencySource(true,false,false,false)==3);
  assert(!f.useTrim(10,true,true,0,false,300));
  assert(f.useTrim(1,false,true,26000,false,300));
  assert(!f.useTrim(1,false,true,26000,false,0));
  assert(f.useTrim(1,false,true,15000,true,300));
  WingControl controller;
  WingControl::Inputs in{};
  in.kgPerGal=3.039076;
  in.dt=1.;
  for(auto& w:in.wing) {
    w.inner=259.04*in.kgPerGal;
    w.outer=960.15*in.kgPerGal;
    w.selected[0]=w.selected[1]=true;
    w.main[0]=w.main[1]={true,false,25};
  }
  // Old CYYT initial quantities. Synthetic demand, including go-around.
  const double start=in.wing[0].inner+in.wing[0].outer;
  double used=0;
  for (int n=0;n<1500;++n) {
    auto out=controller.step(in);
    const double burnKg=n<1159 ? .62 : n<1220 ? 2.5 : .8;
    for(int i=0;i<2;++i) {
      auto& w=in.wing[i];
      auto& d=out.side[i];
      assert(d.gravity>0 && d.feed && d.mainCount==2);
      w.inner+=d.gravity-burnKg; w.outer-=d.gravity;
      assert(w.inner>0 && w.outer>=0);
    }
    used+=burnKg;
  }
  assert(std::abs(in.wing[0].inner+in.wing[0].outer+used-start)<1e-7);
  in.wing[0].frontDry=true;
  in.wing[0].standby={true,false,25};
  auto loss=controller.step(in);
  assert(loss.side[0].standbyFeed && !loss.side[0].mainCount);
  in.wing[0].aftDry=true;
  assert(!controller.step(in).side[0].feed);
  std::mt19937 rand(100);
  for(int n=0;n<100000;n++) {
    for(int i=0;i<2;i++) {
      tank[i]=rand()%33000; demand[i]=rand()%2000;
      f.side[i].sync(tank[i],rand()%2);
      pump[i]={int(rand()%3),bool(rand()%2)};
    }
    auto b=f.burn(tank,demand,pump,rand()%2);
    double diff=0;
    for(int i=0;i<2;i++) {
      assert(b.remaining[i]>=0 && b.used[i]<=demand[i]+1e-9);
      assert(!f.side[i].isolated || f.side[i].aft<=b.remaining[i]+1e-9);
      diff+=tank[i]-b.remaining[i]-b.used[i];
    }
    assert(std::abs(diff)<1e-8);
  }
  puts("PASS: crossfeed, split, emergency, APU, CYYT synthetic go-around, 100000 balances");
}
