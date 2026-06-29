import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { AttractionViewComponent } from './attraction-view.component';

describe('AttractionViewComponent', () => {
  let component: AttractionViewComponent;
  let fixture: ComponentFixture<AttractionViewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, AttractionViewComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AttractionViewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
