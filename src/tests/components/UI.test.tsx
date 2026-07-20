import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card, CardHeader, CardBody } from "../../components/ui/Card";
import { ProgressBar } from "../../components/ui/ProgressBar";

describe("UI Components Rendering tests", () => {
  describe("Badge Component", () => {
    it("should render Badge text content", () => {
      render(<Badge tone="success">Active</Badge>);
      const element = screen.getByText("Active");
      expect(element).toBeInTheDocument();
    });
  });

  describe("Button Component", () => {
    it("should render button children and handle clicks", () => {
      const clickMock = vi.fn();
      render(<Button onClick={clickMock}>Save changes</Button>);
      const btn = screen.getByRole("button", { name: "Save changes" });
      expect(btn).toBeInTheDocument();
      btn.click();
      expect(clickMock).toHaveBeenCalledTimes(1);
    });
  });

  describe("Card Component", () => {
    it("should render header title and body elements", () => {
      render(
        <Card>
          <CardHeader title="Card Title" description="Subtitle information" />
          <CardBody>Inner Card Body</CardBody>
        </Card>
      );
      expect(screen.getByText("Card Title")).toBeInTheDocument();
      expect(screen.getByText("Subtitle information")).toBeInTheDocument();
      expect(screen.getByText("Inner Card Body")).toBeInTheDocument();
    });
  });

  describe("ProgressBar Component", () => {
    it("should render progressbar accessibility role and value parameters", () => {
      render(<ProgressBar value={75} max={100} label="Performance meter" />);
      const progressElement = screen.getByRole("progressbar");
      expect(progressElement).toBeInTheDocument();
      expect(progressElement).toHaveAttribute("aria-valuenow", "75");
    });

    it("should render visible text percentage labels when showLabel is true", () => {
      render(<ProgressBar value={75} max={100} label="75% Complete" showLabel={true} />);
      expect(screen.getByText("75% Complete")).toBeInTheDocument();
    });
  });
});
