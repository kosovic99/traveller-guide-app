import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { PrevNextComponent } from './prev-next.component';

describe('PrevNextComponent', () => {
  let component: PrevNextComponent;
  let fixture: ComponentFixture<PrevNextComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, PrevNextComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PrevNextComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
